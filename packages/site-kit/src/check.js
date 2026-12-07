// @ts-check
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { glob } from "tinyglobby";
import { listPages, loadLocales } from "./steps/pages.js";
import { exists, toPosix } from "./util.js";

/** @typedef {import("./types.js").ResolvedConfig} ResolvedConfig */

/**
 * Validate the content (locale files) and, with `dist: true`, the built output.
 * Errors are things that are broken; warnings are editorial targets.
 * @param {ResolvedConfig} config
 * @param {{ dist?: boolean }} [opts]
 */
export async function check(config, { dist = false } = {}) {
  /** @type {string[]} */
  const errors = [];
  /** @type {string[]} */
  const warnings = [];

  await checkLocales(config, errors, warnings);
  if (dist) await checkOutput(config, errors, warnings);
  return { errors, warnings };
}

/**
 * @param {ResolvedConfig} config
 * @param {string[]} errors
 * @param {string[]} warnings
 */
async function checkLocales(config, errors, warnings) {
  let locales;
  try {
    locales = await loadLocales(config);
  } catch (e) {
    errors.push(/** @type {Error} */ (e).message);
    return;
  }
  const flat = Object.fromEntries(Object.entries(locales).map(([code, data]) => [code, flatten(data)]));
  const allKeys = new Set(Object.values(flat).flatMap((f) => Object.keys(f)));
  for (const [code, keys] of Object.entries(flat)) {
    const missing = [...allKeys].filter((k) => !(k in keys));
    if (missing.length) errors.push(`${code}.json is missing ${missing.length} key(s): ${missing.join(", ")}`);
    for (const [key, value] of Object.entries(keys)) {
      if (typeof value === "string" && value.trim() === "") warnings.push(`${code}.json ${key} is empty`);
    }
    for (const [key, [min, max]] of Object.entries(config.check.lengths)) {
      const value = keys[key];
      if (typeof value !== "string") continue;
      const n = [...value].length;
      if (n < min || n > max) warnings.push(`${code}.json ${key} is ${n} chars (target ${min}–${max})`);
    }
  }
}

/**
 * @param {ResolvedConfig} config
 * @param {string[]} errors
 * @param {string[]} warnings
 */
async function checkOutput(config, errors, warnings) {
  const out = config.paths.out;
  const pages = await listPages(config);

  for (const { slug } of pages) {
    for (const language of config.languages) {
      const rel = path.posix.join(language.path, slug, "index.html");
      const file = path.join(out, rel);
      if (!(await exists(file))) {
        errors.push(`${rel} missing (run the build)`);
        continue;
      }
      const html = await fs.readFile(file, "utf8");
      const where = `dist/${rel}`;

      const lang = /<html[^>]*\blang="([^"]*)"/.exec(html)?.[1];
      if (lang !== language.code) errors.push(`${where}: <html lang="${lang}">, expected "${language.code}"`);

      const h1 = (html.match(/<h1[\s>]/g) || []).length;
      if (h1 !== 1) errors.push(`${where}: ${h1} <h1> elements (must be exactly 1)`);

      if (/\{\{|\{%/.test(html)) errors.push(`${where}: contains unrendered template syntax`);

      for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
        const [, attrs, body] = m;
        if (/\bsrc=/.test(attrs) || !body.trim()) continue;
        const type = /\btype="([^"]*)"/.exec(attrs)?.[1] || "text/javascript";
        if (/json/.test(type)) {
          try {
            JSON.parse(body);
          } catch (e) {
            errors.push(`${where}: invalid JSON in <script type="${type}">: ${/** @type {Error} */ (e).message}`);
          }
        } else {
          try {
            new vm.Script(body);
          } catch (e) {
            errors.push(`${where}: inline <script> syntax error: ${/** @type {Error} */ (e).message}`);
          }
        }
      }

      for (const m of html.matchAll(/<img\b[^>]*>/g)) {
        const tag = m[0];
        if (!/\balt="/.test(tag)) errors.push(`${where}: <img> without alt: ${tag.slice(0, 120)}`);
        if (!/\bwidth="/.test(tag) || !/\bheight="/.test(tag)) warnings.push(`${where}: <img> without width/height: ${tag.slice(0, 120)}`);
      }

      for (const ref of localRefs(html)) {
        let target = path.join(path.dirname(file), decodeURIComponent(ref.split(/[?#]/)[0]));
        if (ref.endsWith("/")) target = path.join(target, "index.html");
        if (!(await exists(target))) errors.push(`${where}: broken reference "${ref}"`);
      }
    }
  }

  // url() inside generated CSS
  for (const css of await glob(["**/*.css"], { cwd: out })) {
    const text = await fs.readFile(path.join(out, css), "utf8");
    for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      const ref = m[1];
      if (isExternal(ref)) continue;
      if (!(await exists(path.join(out, path.dirname(css), ref.split(/[?#]/)[0])))) errors.push(`dist/${toPosix(css)}: broken url(${ref})`);
    }
  }

  if (config.seo.sitemap && !(await exists(path.join(out, "sitemap.xml")))) warnings.push("dist/sitemap.xml missing");
  if (config.seo.robots && !(await exists(path.join(out, "robots.txt")))) warnings.push("dist/robots.txt missing");
}

/** @param {string} ref */
function isExternal(ref) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(ref) || ref.startsWith("/");
}

/**
 * Local URLs referenced by src, href, poster, data, value (language switcher)
 * and srcset attributes. Links ending in "/" point at a folder's index.html.
 * @param {string} html
 * @returns {Set<string>}
 */
function localRefs(html) {
  const refs = new Set();
  for (const m of html.matchAll(/\s(?:src|href|poster|data)="([^"]*)"/g)) {
    if (m[1] && !isExternal(m[1])) refs.add(m[1]);
  }
  for (const m of html.matchAll(/<option\b[^>]*\svalue="([^"]*)"/g)) {
    if (m[1] && !isExternal(m[1]) && m[1].endsWith("/")) refs.add(m[1]);
  }
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const candidate of m[1].split(",")) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url && !isExternal(url)) refs.add(url);
    }
  }
  return refs;
}

/**
 * { a: { b: "x" } } → { "a.b": "x" }
 * @param {Record<string, unknown>} obj
 * @param {string} [prefix]
 * @param {Record<string, unknown>} [out]
 */
function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(/** @type {Record<string, unknown>} */ (v), `${prefix}${k}.`, out);
    else out[`${prefix}${k}`] = v;
  }
  return out;
}
