// @ts-check
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** @typedef {import("./types.js").UserConfig} UserConfig */
/** @typedef {import("./types.js").ResolvedConfig} ResolvedConfig */

export const CONFIG_FILES = ["site.config.mjs", "site.config.js"];

/**
 * Identity helper that gives site.config.mjs autocompletion and type checking.
 * @param {UserConfig} config
 * @returns {UserConfig}
 */
export function defineConfig(config) {
  return config;
}

/** Defaults for everything except baseUrl and languages. */
const DEFAULTS = {
  paths: {
    src: "src",
    pages: "src/pages",
    locales: "content/locales",
    siteData: "content/site.json",
    assets: "assets",
    out: "dist",
    cache: ".cache/site-kit",
  },
  assets: {
    outDir: "assets",
    prune: true,
    exclude: [],
    images: { format: "webp", quality: 80, widths: [480, 960, 1600] },
    svg: { floatPrecision: 3 },
    video: { enabled: true, maxWidth: 1280, crf: 30, preset: "slow", audio: false },
    overrides: {},
  },
  styles: { entries: {} },
  scripts: { entries: {} },
  pages: { minify: true },
  icons: { packages: [] },
  seo: { sitemap: true, robots: true, robotsExtra: [] },
  check: { lengths: {} },
};

/**
 * Merge plain objects recursively; arrays and primitives from `override` replace.
 * @param {any} base
 * @param {any} override
 * @returns {any}
 */
function merge(base, override) {
  if (override === undefined) return base;
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const out = { ...base };
  for (const [key, value] of Object.entries(override)) out[key] = merge(base[key], value);
  return out;
}

/** @param {unknown} v @returns {v is Record<string, unknown>} */
function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Find and load site.config.mjs from `root`, apply defaults and validate.
 * @param {string} [root] project root (default: cwd)
 * @returns {Promise<ResolvedConfig>}
 */
export async function loadConfig(root = process.cwd()) {
  const configFile = CONFIG_FILES.map((f) => path.join(root, f)).find((f) => fs.existsSync(f));
  if (!configFile) throw new Error(`No ${CONFIG_FILES.join(" or ")} found in ${root}`);

  // Query string busts the ESM cache so `dev` picks up config edits.
  const mod = await import(`${pathToFileURL(configFile).href}?t=${Date.now()}`);
  /** @type {UserConfig} */
  const user = mod.default;
  if (!user || typeof user !== "object") throw new Error(`${configFile} must export a config object as default`);

  const merged = merge(DEFAULTS, user);
  /** @type {Record<string, string>} */
  const paths = {};
  for (const [key, value] of Object.entries(merged.paths)) paths[key] = path.resolve(root, value);

  /** @type {ResolvedConfig} */
  const config = { ...merged, root, configFile, paths };
  validate(config);
  return config;
}

/** @param {ResolvedConfig} config */
function validate(config) {
  const problems = [];
  if (!/^https?:\/\/.+\/$/.test(config.baseUrl || "")) problems.push(`baseUrl must be an absolute URL ending in "/", got ${JSON.stringify(config.baseUrl)}`);
  if (!Array.isArray(config.languages) || config.languages.length === 0) problems.push("languages must list at least one language");
  const codes = new Set();
  for (const lang of config.languages || []) {
    if (!lang.code || !lang.locale || lang.path === undefined || !lang.label) problems.push(`language ${JSON.stringify(lang)} needs code, locale, path and label`);
    if (codes.has(lang.code)) problems.push(`language "${lang.code}" is listed twice`);
    codes.add(lang.code);
    if (lang.path !== "" && !/^[^/].*\/$/.test(lang.path)) problems.push(`language "${lang.code}": path must be "" or like "en/", got ${JSON.stringify(lang.path)}`);
  }
  if (config.languages?.[0] && config.languages[0].path !== "") problems.push("the first (default) language must have path \"\"");
  for (const [name, file] of Object.entries({ ...config.styles.entries, ...config.scripts.entries })) {
    if (!fs.existsSync(path.resolve(config.root, file))) problems.push(`entry "${name}": ${file} does not exist`);
  }
  if (problems.length) throw new Error(`Invalid site config (${config.configFile}):\n  - ${problems.join("\n  - ")}`);
}
