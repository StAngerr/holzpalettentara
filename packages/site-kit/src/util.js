// @ts-check
import crypto from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

/**
 * Short content hash used in output file names (cache busting).
 * @param {string | Buffer | Uint8Array} data
 */
export function contentHash(data) {
  return crypto.createHash("sha256").update(data).digest("hex").slice(0, 8);
}

/**
 * Stable hash of arbitrary JSON-able values + buffers (cache keys).
 * @param {...(string | number | Buffer | object | undefined)} parts
 */
export function hashKey(...parts) {
  const h = crypto.createHash("sha256");
  for (const part of parts) {
    if (Buffer.isBuffer(part)) h.update(part);
    else h.update(JSON.stringify(part ?? null));
    h.update("\0");
  }
  return h.digest("hex").slice(0, 16);
}

/**
 * "img/photo.jpg" + "-480w" + hash + ".webp" → "img/photo-480w.1a2b3c4d.webp"
 * @param {string} relPath source path relative to the assets folder (posix)
 * @param {string} hash
 * @param {{ suffix?: string, ext?: string }} [opts]
 */
export function hashedName(relPath, hash, { suffix = "", ext } = {}) {
  const parsed = path.posix.parse(relPath);
  const extension = ext ?? parsed.ext.slice(1);
  return path.posix.join(parsed.dir, `${parsed.name}${suffix}.${hash}${extension ? `.${extension}` : ""}`);
}

/** @param {string} p */
export const toPosix = (p) => p.split(path.sep).join("/");

/**
 * Version of an installed package, found by walking up from any file inside it.
 * Works even when the package's "exports" hide package.json.
 * @param {string} name package name
 * @param {string} resolvedFile absolute path of a file inside the package (e.g. its entry)
 */
export function packageVersion(name, resolvedFile) {
  let dir = path.dirname(resolvedFile);
  while (dir !== path.dirname(dir)) {
    const file = path.join(dir, "package.json");
    if (fsSync.existsSync(file)) {
      const pkg = JSON.parse(fsSync.readFileSync(file, "utf8"));
      if (pkg.name === name) return /** @type {string} */ (pkg.version);
    }
    dir = path.dirname(dir);
  }
  return "unknown";
}

/**
 * Relative URL from one output file to another (both relative to the output dir).
 * relativeUrl("en/index.html", "assets/a.css") → "../assets/a.css"
 * @param {string} fromFile
 * @param {string} toFile
 */
export function relativeUrl(fromFile, toFile) {
  const rel = path.posix.relative(path.posix.dirname(fromFile), toFile);
  return rel === "" ? "./" : rel;
}

/**
 * @param {string} file
 * @param {string | Uint8Array} data
 */
export async function writeFile(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
}

/** @param {string} file */
export async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * Run `fn` over `items` with at most `limit` in flight.
 * @template T, R
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T) => Promise<R>} fn
 * @returns {Promise<R[]>}
 */
export async function mapLimit(items, limit, fn) {
  /** @type {R[]} */
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

/** @param {number} bytes */
export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export const log = {
  /** @param {string} step @param {string} msg */
  step: (step, msg) => console.log(`  ${step.padEnd(8)} ${msg}`),
  /** @param {string} msg */
  info: (msg) => console.log(msg),
  /** @param {string} msg */
  warn: (msg) => console.warn(`  ⚠ ${msg}`),
  /** @param {string} msg */
  error: (msg) => console.error(`  ✖ ${msg}`),
};

/**
 * Time an async step and return its result.
 * @template T
 * @param {() => Promise<T>} fn
 * @returns {Promise<[T, string]>}
 */
export async function timed(fn) {
  const start = performance.now();
  const result = await fn();
  const ms = performance.now() - start;
  return [result, ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`];
}
