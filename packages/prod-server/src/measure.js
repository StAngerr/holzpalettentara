// @ts-check
import fs from "node:fs/promises";
import path from "node:path";
import * as chromeLauncher from "chrome-launcher";
import lighthouse, { desktopConfig } from "lighthouse";
import { startServer } from "./server.js";

/** @typedef {import("./types.js").ServerOptions} ServerOptions */
/** @typedef {import("./types.js").MeasureOptions} MeasureOptions */
/** @typedef {import("./types.js").MeasureResult} MeasureResult */
/** @typedef {import("./types.js").FormFactor} FormFactor */

const METRICS = /** @type {const} */ ({
  LCP: "largest-contentful-paint",
  FCP: "first-contentful-paint",
  TBT: "total-blocking-time",
  CLS: "cumulative-layout-shift",
  SI: "speed-index",
  bytes: "total-byte-weight",
});

/**
 * Run Lighthouse against the production-like server (or absolute URLs) and write
 * HTML + JSON reports. Mobile uses Lighthouse's default mobile emulation and
 * simulated slow-4G throttling; desktop uses its desktop preset.
 * @param {ServerOptions} serverOptions
 * @param {MeasureOptions} options
 * @returns {Promise<{ results: MeasureResult[], outDir: string, failed: MeasureResult[] }>}
 */
export async function measure(serverOptions, options) {
  const relative = options.all ? await findPages(serverOptions.dir) : options.pages.length ? options.pages : ["/"];
  const needsServer = relative.some((p) => !/^https?:\/\//.test(p));
  const server = needsServer ? await startServer({ ...serverOptions, port: 0, log: false }) : null;
  if (server) console.log(`Measuring ${serverOptions.dir} via ${server.url} (${server.protocol}, preset ${serverOptions.preset})`);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outDir = path.resolve(options.outDir || path.join(serverOptions.cacheDir, "lighthouse", stamp));
  await fs.mkdir(outDir, { recursive: true });

  const chrome = await chromeLauncher.launch({
    chromeFlags: ["--headless=new", "--ignore-certificate-errors", "--no-first-run", "--no-default-browser-check"],
  });
  /** @type {MeasureResult[]} */
  const results = [];
  try {
    for (const page of relative) {
      const url = /^https?:\/\//.test(page) ? page : new URL(page.replace(/^\//, ""), server?.url).href;
      for (const formFactor of options.formFactors) {
        /** @type {Array<{ lhr: any, html: string, json: string }>} */
        const runs = [];
        for (let i = 0; i < options.runs; i++) {
          process.stdout.write(`  ${formFactor.padEnd(7)} ${url}  run ${i + 1}/${options.runs}…\r`);
          const result = await lighthouse(
            url,
            { port: chrome.port, output: ["html", "json"], logLevel: "error", onlyCategories: options.categories },
            formFactor === "desktop" ? desktopConfig : undefined,
          );
          if (!result) throw new Error(`Lighthouse returned no result for ${url}`);
          const [html, json] = /** @type {string[]} */ (result.report);
          runs.push({ lhr: result.lhr, html, json });
        }
        // Median run by performance score.
        runs.sort((a, b) => (a.lhr.categories.performance?.score ?? 0) - (b.lhr.categories.performance?.score ?? 0));
        const chosen = runs[Math.floor(runs.length / 2)];
        const name = `${slug(url)}-${formFactor}`;
        await fs.writeFile(path.join(outDir, `${name}.html`), chosen.html);
        await fs.writeFile(path.join(outDir, `${name}.json`), chosen.json);
        results.push(summarise(url, formFactor, chosen.lhr, path.join(outDir, `${name}.html`)));
      }
    }
  } finally {
    process.stdout.write(" ".repeat(100) + "\r");
    await chrome.kill();
    await server?.close();
  }

  await fs.writeFile(path.join(outDir, "summary.json"), JSON.stringify(results, null, 2));
  printTable(results, server ? server.url : "");
  const failed = options.minScore === undefined ? [] : results.filter((r) => (r.scores.performance ?? 0) < /** @type {number} */ (options.minScore));
  return { results, outDir, failed };
}

/**
 * @param {string} url
 * @param {FormFactor} formFactor
 * @param {any} lhr
 * @param {string} report
 * @returns {MeasureResult}
 */
function summarise(url, formFactor, lhr, report) {
  /** @type {Record<string, number | null>} */
  const scores = {};
  for (const [id, category] of Object.entries(/** @type {Record<string, { score: number | null }>} */ (lhr.categories))) {
    scores[id] = category.score === null ? null : Math.round(category.score * 100);
  }
  /** @type {Record<string, number | undefined>} */
  const metrics = {};
  for (const [label, audit] of Object.entries(METRICS)) metrics[label] = lhr.audits[audit]?.numericValue;
  return { url, formFactor, scores, metrics, report };
}

/** Every index.html in the folder → "/", "/en/", … @param {string} dir */
async function findPages(dir) {
  const entries = await fs.readdir(dir, { recursive: true });
  return entries
    .filter((f) => path.basename(f) === "index.html")
    .map((f) => `/${path.dirname(f).split(path.sep).join("/")}/`.replace(/^\/\.\/$/, "/").replace(/\/\.\//, "/"))
    .sort();
}

/** @param {string} url */
function slug(url) {
  const u = new URL(url);
  return (u.hostname.replace(/^localhost$/, "local") + u.pathname).replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "") || "page";
}

/** @param {MeasureResult[]} results @param {string} base */
function printTable(results, base) {
  const ms = (/** @type {number | undefined} */ v) => (v === undefined ? "–" : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`);
  const rows = results.map((r) => [
    base ? r.url.replace(base, "/") : r.url,
    r.formFactor,
    ...["performance", "accessibility", "best-practices", "seo"].map((c) => String(r.scores[c] ?? "–")),
    ms(r.metrics.LCP),
    ms(r.metrics.FCP),
    ms(r.metrics.TBT),
    r.metrics.CLS === undefined ? "–" : r.metrics.CLS.toFixed(3),
    ms(r.metrics.SI),
    r.metrics.bytes === undefined ? "–" : `${(r.metrics.bytes / 1024).toFixed(0)} KB`,
  ]);
  const head = ["page", "device", "perf", "a11y", "best", "seo", "LCP", "FCP", "TBT", "CLS", "SI", "weight"];
  const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (/** @type {string[]} */ cells) => cells.map((c, i) => (i < 2 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join("  ");
  console.log(`\n${line(head)}\n${widths.map((w) => "─".repeat(w)).join("  ")}`);
  for (const row of rows) console.log(line(row));
}
