// @ts-check
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** @typedef {import("./types.js").ServerOptions} ServerOptions */
/** @typedef {import("./types.js").UserOptions} UserOptions */
/** @typedef {import("./types.js").PresetName} PresetName */

export const CONFIG_FILE = "prod-server.config.mjs";

/**
 * How different hosts answer. Approximations of their documented behaviour:
 * - cdn: hashed files cached for a year (immutable), HTML revalidated, brotli + gzip.
 * - github-pages: every file `max-age=600`, gzip only.
 * - no-cache: nothing cacheable (every load is a cold load), brotli + gzip.
 * @type {Record<PresetName, Pick<ServerOptions, "cacheControl" | "compression">>}
 */
export const PRESETS = {
  cdn: {
    cacheControl: {
      html: "public, max-age=0, must-revalidate",
      hashed: "public, max-age=31536000, immutable",
      other: "public, max-age=3600",
    },
    compression: { brotli: true, gzip: true, threshold: 1024 },
  },
  "github-pages": {
    cacheControl: { html: "max-age=600", hashed: "max-age=600", other: "max-age=600" },
    compression: { brotli: false, gzip: true, threshold: 1024 },
  },
  "no-cache": {
    cacheControl: { html: "no-store", hashed: "no-store", other: "no-store" },
    compression: { brotli: true, gzip: true, threshold: 1024 },
  },
};

/** @type {Omit<ServerOptions, "cacheControl" | "compression">} */
const DEFAULTS = {
  dir: "dist",
  port: 4300,
  host: "localhost",
  http2: false,
  preset: "cdn",
  latency: 0,
  // name.1a2b3c4d.ext — what site-kit, Vite, webpack… produce
  hashedPattern: "\\.[0-9a-f]{8,}\\.[a-z0-9]+$",
  headers: [],
  cleanUrls: true,
  notFound: "404.html",
  log: true,
  cacheDir: ".cache/prod-server",
};

/**
 * Load prod-server.config.mjs from `cwd` (optional).
 * @param {string} cwd
 * @returns {Promise<UserOptions>}
 */
export async function loadConfigFile(cwd) {
  const file = path.join(cwd, CONFIG_FILE);
  if (!fs.existsSync(file)) return {};
  const mod = await import(pathToFileURL(file).href);
  return mod.default || {};
}

/**
 * defaults < preset < config file < CLI. Paths are resolved against `cwd`.
 * @param {UserOptions} fromFile
 * @param {UserOptions} fromCli
 * @param {string} cwd
 * @param {{ requireDir?: boolean }} [opts] false when only live URLs are measured
 * @returns {ServerOptions}
 */
export function resolveOptions(fromFile, fromCli, cwd, { requireDir = true } = {}) {
  const preset = fromCli.preset || fromFile.preset || DEFAULTS.preset;
  if (!PRESETS[preset]) throw new Error(`Unknown preset "${preset}". Use one of: ${Object.keys(PRESETS).join(", ")}`);
  const base = PRESETS[preset];
  const defined = (/** @type {object} */ o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  /** @type {ServerOptions} */
  const options = {
    ...DEFAULTS,
    ...defined(fromFile),
    ...defined(fromCli),
    preset,
    cacheControl: { ...base.cacheControl, ...fromFile.cacheControl, ...fromCli.cacheControl },
    compression: { ...base.compression, ...fromFile.compression, ...fromCli.compression },
  };
  options.dir = path.resolve(cwd, options.dir);
  options.cacheDir = path.resolve(cwd, options.cacheDir);
  if (requireDir && !fs.existsSync(options.dir)) throw new Error(`Folder to serve not found: ${options.dir} (build the site first)`);
  return options;
}
