// @ts-check
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import { promisify } from "node:util";

const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);

export const MIME = /** @type {Record<string, string>} */ ({
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".pdf": "application/pdf",
});

/** Text-like types compress well; images, video and woff2 are already compressed. */
export function isCompressible(/** @type {string} */ type) {
  return /^(text\/|application\/(json|javascript|xml|manifest\+json)|image\/svg\+xml|font\/ttf)/.test(type);
}

/**
 * @typedef {object} FileInfo
 * @property {string} file absolute path
 * @property {number} size
 * @property {Date} mtime
 * @property {string} type MIME type
 * @property {string} hash content hash (for the ETag)
 */

/**
 * Per-file metadata and compressed variants, cached in memory and invalidated
 * when the file's size or mtime changes (so a rebuild while serving is picked up).
 */
export class FileStore {
  constructor() {
    /** @type {Map<string, { key: string, info: FileInfo, data: Buffer, encoded: Map<string, Buffer> }>} */
    this.cache = new Map();
  }

  /**
   * @param {string} file absolute path
   * @returns {Promise<{ info: FileInfo, data: Buffer, encoded: Map<string, Buffer> } | null>}
   */
  async get(file) {
    let stat;
    try {
      stat = await fs.stat(file);
    } catch {
      return null;
    }
    if (!stat.isFile()) return null;
    const key = `${stat.size}:${stat.mtimeMs}`;
    const hit = this.cache.get(file);
    if (hit && hit.key === key) return hit;

    const data = await fs.readFile(file);
    const info = {
      file,
      size: stat.size,
      mtime: stat.mtime,
      type: MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      hash: crypto.createHash("sha1").update(data).digest("base64url").slice(0, 16),
    };
    const entry = { key, info, data, encoded: new Map() };
    this.cache.set(file, entry);
    return entry;
  }

  /**
   * Compressed bytes at maximum quality, computed once per file version — what a
   * CDN stores after the first request (or what pre-compressed deploys ship).
   * @param {{ data: Buffer, encoded: Map<string, Buffer> }} entry
   * @param {"br" | "gzip"} encoding
   */
  async encode(entry, encoding) {
    let out = entry.encoded.get(encoding);
    if (!out) {
      out =
        encoding === "br"
          ? await brotli(entry.data, {
              params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
                [zlib.constants.BROTLI_PARAM_SIZE_HINT]: entry.data.length,
              },
            })
          : await gzip(entry.data, { level: 9 });
      entry.encoded.set(encoding, out);
    }
    return out;
  }
}

/**
 * Pick the best encoding the client accepts ("br" > "gzip"), honouring q=0.
 * @param {string | undefined} header Accept-Encoding
 * @param {{ brotli: boolean, gzip: boolean }} allowed
 * @returns {"br" | "gzip" | null}
 */
export function negotiateEncoding(header, allowed) {
  if (!header) return null;
  const accepted = new Set(
    header
      .split(",")
      .map((part) => part.trim().split(";"))
      .filter(([, q]) => !q || Number(q.split("=")[1]) > 0)
      .map(([name]) => name.trim().toLowerCase()),
  );
  if (allowed.brotli && accepted.has("br")) return "br";
  if (allowed.gzip && (accepted.has("gzip") || accepted.has("*"))) return "gzip";
  return null;
}
