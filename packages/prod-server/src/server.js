// @ts-check
import http from "node:http";
import http2 from "node:http2";
import path from "node:path";
import { localhostCertificate } from "./cert.js";
import { FileStore, isCompressible, negotiateEncoding } from "./files.js";

/** @typedef {import("./types.js").ServerOptions} ServerOptions */
/** @typedef {http.IncomingMessage | http2.Http2ServerRequest} Req */
/**
 * The part of http.ServerResponse / http2.Http2ServerResponse used here (both implement it).
 * @typedef {object} Res
 * @property {boolean} headersSent
 * @property {(status: number, headers?: Record<string, string | number>) => Res} writeHead
 * @property {(body?: Buffer | string) => void} end
 */

/**
 * Serve `options.dir` the way a production CDN would: compression, cache headers,
 * ETag/304, ranges, clean URLs, optional HTTPS + HTTP/2 and artificial latency.
 * @param {ServerOptions} options
 * @returns {Promise<{ url: string, port: number, protocol: string, close: () => Promise<void> }>}
 */
export async function startServer(options) {
  const root = path.resolve(options.dir);
  const store = new FileStore();
  const hashed = new RegExp(options.hashedPattern, "i");
  const rules = options.headers.map((rule) => ({ test: globToRegExp(rule.match), headers: rule.headers }));

  /** @param {Req} req @param {unknown} rawRes */
  const handler = async (req, rawRes) => {
    const res = /** @type {Res} */ (rawRes);
    const started = performance.now();
    /** @type {{ status: number, bytes: number, raw?: number, encoding?: string }} */
    let sent = { status: 500, bytes: 0 };
    try {
      sent = await respond(req, res);
    } catch (e) {
      if (!res.headersSent) res.writeHead(500, { "content-type": "text/plain" });
      res.end(String(/** @type {Error} */ (e).message));
    }
    if (options.log) logLine(req, sent, performance.now() - started);
  };

  /**
   * @param {Req} req
   * @param {Res} res
   * @returns {Promise<{ status: number, bytes: number, raw?: number, encoding?: string }>}
   */
  async function respond(req, res) {
    if (options.latency > 0) await new Promise((r) => setTimeout(r, options.latency));
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { allow: "GET, HEAD" }).end();
      return { status: 405, bytes: 0 };
    }

    // Prefix instead of a base URL: "//x" must stay a path, not become a protocol-relative URL.
    const raw = req.url || "/";
    const url = new URL(`http://localhost${raw.startsWith("/") ? raw : `/${raw}`}`);
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400).end();
      return { status: 400, bytes: 0 };
    }
    const target = path.join(root, pathname);
    if (target !== root && !target.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return { status: 403, bytes: 0 };
    }

    // Folders: /en → 301 /en/ (like static hosts), /en/ → /en/index.html.
    let entry = await store.get(target);
    if (!entry) {
      const index = await store.get(path.join(target, "index.html"));
      if (index && !pathname.endsWith("/")) {
        res.writeHead(301, { location: `${pathname}/${url.search}`, "cache-control": options.cacheControl.html }).end();
        return { status: 301, bytes: 0 };
      }
      entry = index || (options.cleanUrls && !pathname.endsWith("/") ? await store.get(`${target}.html`) : null);
    }

    let status = 200;
    if (!entry) {
      const notFound = options.notFound ? await store.get(path.join(root, options.notFound)) : null;
      if (!notFound) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }).end(`404 ${pathname}`);
        return { status: 404, bytes: 0 };
      }
      entry = notFound;
      status = 404;
    }

    const { info } = entry;
    const isHtml = info.type.startsWith("text/html");
    /** @type {Record<string, string | number>} */
    const headers = {
      "content-type": info.type,
      "cache-control": status === 404 ? "no-store" : isHtml ? options.cacheControl.html : hashed.test(info.file) ? options.cacheControl.hashed : options.cacheControl.other,
      "last-modified": info.mtime.toUTCString(),
      "x-content-type-options": "nosniff",
      "accept-ranges": "bytes",
    };
    for (const rule of rules) if (rule.test.test(pathname)) Object.assign(headers, rule.headers);

    const compressible = isCompressible(info.type) && info.size >= options.compression.threshold;
    const encoding = compressible && !req.headers.range ? negotiateEncoding(/** @type {string | undefined} */ (req.headers["accept-encoding"]), options.compression) : null;
    if (compressible) headers.vary = "Accept-Encoding";
    // Encoding-specific strong ETag, as CDNs do.
    const etag = `"${info.hash}${encoding ? `-${encoding}` : ""}"`;
    headers.etag = etag;

    if (status === 200 && isNotModified(req, etag, info.mtime)) {
      delete headers["content-type"];
      res.writeHead(304, headers).end();
      return { status: 304, bytes: 0 };
    }

    // Single byte range (video seeking). Ranges are served uncompressed.
    const range = status === 200 && typeof req.headers.range === "string" ? /^bytes=(\d*)-(\d*)$/.exec(req.headers.range) : null;
    if (range) {
      const start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
      if (start > end || start >= info.size) {
        res.writeHead(416, { "content-range": `bytes */${info.size}` }).end();
        return { status: 416, bytes: 0 };
      }
      const body = entry.data.subarray(start, end + 1);
      res.writeHead(206, { ...headers, "content-range": `bytes ${start}-${end}/${info.size}`, "content-length": body.length });
      res.end(req.method === "HEAD" ? undefined : body);
      return { status: 206, bytes: body.length };
    }

    const body = encoding ? await store.encode(entry, encoding) : entry.data;
    if (encoding) headers["content-encoding"] = encoding;
    headers["content-length"] = body.length;
    res.writeHead(status, headers);
    res.end(req.method === "HEAD" ? undefined : body);
    return { status, bytes: body.length, raw: info.size, encoding: encoding || undefined };
  }

  const server = options.http2
    ? http2.createSecureServer({ ...(await localhostCertificate(options.cacheDir)), allowHTTP1: true }, handler)
    : http.createServer(handler);

  await new Promise((resolve, reject) => {
    server.once("error", (/** @type {NodeJS.ErrnoException} */ e) =>
      reject(e.code === "EADDRINUSE" ? new Error(`Port ${options.port} is already in use (try --port)`) : e),
    );
    server.listen(options.port, options.host, () => resolve(undefined));
  });

  const address = /** @type {import("node:net").AddressInfo} */ (server.address());
  const protocol = options.http2 ? "https" : "http";
  return {
    url: `${protocol}://${options.host}:${address.port}/`,
    port: address.port,
    protocol: options.http2 ? "HTTP/2 (TLS)" : "HTTP/1.1",
    close: () =>
      new Promise((resolve) => {
        if ("closeAllConnections" in server) server.closeAllConnections();
        server.close(() => resolve(undefined));
      }),
  };
}

/**
 * @param {Req} req
 * @param {string} etag
 * @param {Date} mtime
 */
function isNotModified(req, etag, mtime) {
  const ifNoneMatch = req.headers["if-none-match"];
  if (typeof ifNoneMatch === "string") return ifNoneMatch.split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
  const ifModifiedSince = req.headers["if-modified-since"];
  if (typeof ifModifiedSince === "string") return Math.floor(mtime.getTime() / 1000) <= Math.floor(Date.parse(ifModifiedSince) / 1000);
  return false;
}

/** "/assets/**" → /^\/assets\/.*$/ ; "*" = one path segment. @param {string} glob */
export function globToRegExp(glob) {
  const source = glob
    .split("**")
    .map((part) => part.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]"))
    .join(".*");
  return new RegExp(`^${source}$`);
}

/**
 * @param {Req} req
 * @param {{ status: number, bytes: number, raw?: number, encoding?: string }} sent
 * @param {number} ms
 */
function logLine(req, sent, ms) {
  const kb = (/** @type {number} */ n) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);
  const size = sent.encoding && sent.raw ? `${kb(sent.raw)} → ${kb(sent.bytes)} ${sent.encoding}` : kb(sent.bytes);
  const proto = "httpVersion" in req ? `h${req.httpVersion === "2.0" ? "2" : "1"}` : "";
  console.log(`${sent.status} ${proto} ${req.method} ${req.url}  ${size}  ${Math.round(ms)} ms`);
}
