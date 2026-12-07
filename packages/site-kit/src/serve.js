// @ts-check
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const TYPES = /** @type {Record<string, string>} */ ({
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
});

const RELOAD_PATH = "/__site-kit-reload";
const RELOAD_SNIPPET = `<script>new EventSource("${RELOAD_PATH}").onmessage=()=>location.reload()</script>`;

/**
 * Static server for the output folder, served at the web root like production.
 * Supports range requests (video seeking). With `liveReload`, HTML responses get a
 * tiny script that reloads the page when `reload()` is called.
 * @param {string} root
 * @param {{ port?: number, liveReload?: boolean }} [opts]
 */
export function serve(root, { port = 4173, liveReload = false } = {}) {
  root = path.resolve(root); // normalised, so the path-traversal check below compares like with like
  /** @type {Set<http.ServerResponse>} */
  const clients = new Set();

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);

    if (liveReload && urlPath === RELOAD_PATH) {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      res.write(": connected\n\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }

    let file = path.join(root, urlPath);
    if (!file.startsWith(root)) return void res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!urlPath.endsWith("/")) return void res.writeHead(301, { Location: `${urlPath}/` }).end();
      file = path.join(file, "index.html");
    }
    if (!fs.existsSync(file)) {
      console.log(`404 ${urlPath}`);
      return void res.writeHead(404, { "Content-Type": "text/plain" }).end(`404 ${urlPath}`);
    }

    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    if (liveReload && type.startsWith("text/html")) {
      const html = fs.readFileSync(file, "utf8").replace("</body>", `${RELOAD_SNIPPET}</body>`);
      return void res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }).end(html);
    }

    const { size } = fs.statSync(file);
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
      return void fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" });
    fs.createReadStream(file).pipe(res);
  });

  server.listen(port, () => console.log(`Serving ${root} at http://localhost:${port}/`));
  return {
    server,
    reload() {
      for (const client of clients) client.write("data: reload\n\n");
    },
  };
}
