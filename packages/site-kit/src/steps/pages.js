// @ts-check
import fs from "node:fs/promises";
import path from "node:path";
import { minify } from "html-minifier-terser";
import { glob } from "tinyglobby";
import { createEnvironment } from "../templating/environment.js";
import { exists, relativeUrl, toPosix, writeFile } from "../util.js";

/** @typedef {import("../context.js").BuildContext} BuildContext */
/** @typedef {import("../types.js").ResolvedConfig} ResolvedConfig */
/** @typedef {import("../types.js").PageInfo} PageInfo */

/** Template variables set by site-kit; locale files must not use these top-level keys. */
const RESERVED = ["site", "siteUrl", "page", "languages", "build"];

/** @type {import("html-minifier-terser").Options} */
const MINIFY_OPTIONS = {
  collapseWhitespace: true,
  conservativeCollapse: true,
  collapseBooleanAttributes: true,
  removeComments: true,
  ignoreCustomComments: [/^!/], // keeps <!--! licence notices -->
  removeRedundantAttributes: true,
  useShortDoctype: true,
};

/**
 * Every .njk file in the pages folder × every language.
 * index.njk → <lang>/index.html, about.njk → <lang>/about/index.html.
 * @param {ResolvedConfig} config
 */
export async function listPages(config) {
  const files = (await glob(["**/*.njk"], { cwd: config.paths.pages })).sort();
  return files.map((file) => {
    const name = file.replace(/\.njk$/, "");
    const slug = name === "index" ? "" : `${name.replace(/(^|\/)index$/, "")}/`;
    return { file, name, slug };
  });
}

/**
 * Render all pages for all languages with Nunjucks. Each locale file's keys are
 * top-level template variables ({{ meta.title }}), next to `site`, `page`,
 * `languages`, `siteUrl` and `build`.
 * @param {BuildContext} ctx
 */
export async function renderPages(ctx) {
  const { config } = ctx;
  const pagesDirInSrc = toPosix(path.relative(config.paths.src, config.paths.pages));
  if (pagesDirInSrc.startsWith("..")) throw new Error(`paths.pages (${config.paths.pages}) must be inside paths.src`);

  /** @type {{ page: PageInfo | null }} */
  const state = { page: null };
  const env = createEnvironment(ctx, state);
  const site = (await exists(config.paths.siteData)) ? JSON.parse(await fs.readFile(config.paths.siteData, "utf8")) : {};
  const locales = await loadLocales(config);
  const pages = await listPages(config);
  const build = { year: new Date().getFullYear(), mode: ctx.mode };
  const written = [];

  for (const { file, name, slug } of pages) {
    for (const language of config.languages) {
      const outputPath = path.posix.join(language.path, slug, "index.html");
      /** @type {PageInfo} */
      const page = {
        name,
        lang: language.code,
        locale: language.locale,
        outputPath,
        url: config.baseUrl + language.path + slug,
        isDefaultLanguage: language === config.languages[0],
      };
      const languages = config.languages.map((l) => ({
        ...l,
        url: config.baseUrl + l.path + slug,
        href: relativeUrl(outputPath, path.posix.join(l.path, slug, "index.html")).replace(/index\.html$/, "") || "./",
        current: l.code === language.code,
      }));

      state.page = page;
      let html;
      try {
        html = env.render(path.posix.join(pagesDirInSrc, file), { ...locales[language.code], site, siteUrl: config.baseUrl, page, languages, build });
      } catch (e) {
        throw new Error(`${file} [${language.code}]: ${/** @type {Error} */ (e).message}`);
      } finally {
        state.page = null;
      }
      if (config.pages.minify) html = await minify(html, MINIFY_OPTIONS);
      await writeFile(path.join(config.paths.out, outputPath), html);
      written.push(outputPath);
    }
  }
  return { pages: written, summary: `${written.length} pages (${pages.length} × ${config.languages.length} languages)` };
}

/**
 * @param {ResolvedConfig} config
 * @returns {Promise<Record<string, Record<string, unknown>>>}
 */
export async function loadLocales(config) {
  /** @type {Record<string, Record<string, unknown>>} */
  const locales = {};
  for (const { code } of config.languages) {
    const file = path.join(config.paths.locales, `${code}.json`);
    if (!(await exists(file))) throw new Error(`Missing locale file ${toPosix(path.relative(config.root, file))}`);
    try {
      locales[code] = JSON.parse(await fs.readFile(file, "utf8"));
    } catch (e) {
      throw new Error(`${toPosix(path.relative(config.root, file))} is not valid JSON: ${/** @type {Error} */ (e).message}`);
    }
    const clash = RESERVED.filter((key) => key in locales[code]);
    if (clash.length) throw new Error(`${code}.json uses reserved top-level key(s): ${clash.join(", ")}`);
  }
  return locales;
}
