// @ts-check
import path from "node:path";
import { listPages } from "./pages.js";
import { writeFile } from "../util.js";

/** @typedef {import("../context.js").BuildContext} BuildContext */

/** @param {string} s */
const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/**
 * sitemap.xml (every page in every language, with hreflang alternates + x-default)
 * and robots.txt pointing at it. No <lastmod>/<priority>: Google ignores priority,
 * and a lastmod of "every build" would be inaccurate.
 * @param {BuildContext} ctx
 */
export async function writeSeoFiles(ctx) {
  const { config } = ctx;
  const written = [];

  if (config.seo.sitemap) {
    const pages = await listPages(config);
    const urls = pages.flatMap(({ slug }) => {
      const alternates = config.languages
        .map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${xml(config.baseUrl + l.path + slug)}" />`)
        .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${xml(config.baseUrl + config.languages[0].path + slug)}" />`)
        .join("\n");
      return config.languages.map((l) => `  <url>\n    <loc>${xml(config.baseUrl + l.path + slug)}</loc>\n${alternates}\n  </url>`);
    });
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
    await writeFile(path.join(config.paths.out, "sitemap.xml"), sitemap);
    written.push(`sitemap.xml (${urls.length} URLs)`);
  }

  if (config.seo.robots) {
    const lines = ["User-agent: *", "Allow: /", ...config.seo.robotsExtra, ""];
    if (config.seo.sitemap) lines.push(`Sitemap: ${config.baseUrl}sitemap.xml`, "");
    await writeFile(path.join(config.paths.out, "robots.txt"), lines.join("\n"));
    written.push("robots.txt");
  }
  return { summary: written.join(", ") || "disabled" };
}
