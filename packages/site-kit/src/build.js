// @ts-check
import fs from "node:fs/promises";
import { createContext } from "./context.js";
import { check } from "./check.js";
import { processAssets } from "./steps/assets.js";
import { buildStyles } from "./steps/styles.js";
import { buildScripts } from "./steps/scripts.js";
import { renderPages } from "./steps/pages.js";
import { writeSeoFiles } from "./steps/seo.js";
import { pruneAssets } from "./steps/prune.js";
import { exists, log, timed } from "./util.js";

/** @typedef {import("./types.js").ResolvedConfig} ResolvedConfig */
/** @typedef {import("./types.js").BuildOptions} BuildOptions */
/** @typedef {import("./types.js").StepName} StepName */
/** @typedef {import("./context.js").BuildContext} BuildContext */

/**
 * The pipeline, in order. Each step is an independent module; they only share the
 * context (config + manifest of generated files).
 * @type {Array<{ name: StepName, run: (ctx: BuildContext) => Promise<{ summary?: string }>, usesManifest: boolean }>}
 */
export const STEPS = [
  { name: "assets", run: processAssets, usesManifest: false }, // images, SVG, video, fonts → hashed files
  { name: "styles", run: buildStyles, usesManifest: true }, // Tailwind + Lightning CSS, url() → hashed assets
  { name: "scripts", run: buildScripts, usesManifest: false }, // esbuild bundle + minify
  { name: "pages", run: renderPages, usesManifest: true }, // Nunjucks × languages, HTML minify
  { name: "seo", run: writeSeoFiles, usesManifest: false }, // sitemap.xml, robots.txt
  { name: "prune", run: pruneAssets, usesManifest: true }, // drop generated files nothing references
];

/**
 * Full build: wipe the output folder, run every step, then check the output.
 * With `only`, run just those steps on top of the previous build (no wipe, no prune).
 * @param {ResolvedConfig} config
 * @param {BuildOptions} [options]
 */
export async function build(config, { mode = "build", only, check: runCheck = true } = {}) {
  const ctx = createContext(config, { mode });
  const partial = Boolean(only && only.length);
  const steps = partial ? STEPS.filter((s) => s.name !== "prune" && only?.includes(s.name)) : STEPS;
  if (partial && steps.length === 0) throw new Error(`--only expects some of: ${STEPS.map((s) => s.name).join(", ")}`);

  if (partial) {
    // Reuse the previous build's manifest so e.g. `--only styles` can resolve url(fonts/…).
    if (await exists(ctx.manifestFile)) await ctx.manifest.load(ctx.manifestFile);
    else if (steps.some((s) => s.usesManifest) && !steps.some((s) => s.name === "assets")) steps.unshift(STEPS[0]);
  } else {
    await fs.rm(config.paths.out, { recursive: true, force: true });
  }

  log.info(`site-kit ${partial ? `build --only ${steps.map((s) => s.name).join(",")}` : mode === "dev" ? "dev build" : "build"} → ${config.paths.out}`);
  const [, total] = await timed(async () => {
    for (const step of steps) {
      const [result, time] = await timed(() => step.run(ctx));
      log.step(step.name, `${result.summary || "done"}  (${time})`);
    }
  });
  await ctx.manifest.save(ctx.manifestFile);

  let problems = { errors: /** @type {string[]} */ ([]), warnings: /** @type {string[]} */ ([]) };
  if (!partial && runCheck) {
    problems = await check(config, { dist: true });
    report(problems);
  }
  log.info(`done in ${total}`);
  return { ctx, ...problems };
}

/** @param {{ errors: string[], warnings: string[] }} problems */
export function report({ errors, warnings }) {
  for (const w of warnings) log.warn(w);
  for (const e of errors) log.error(e);
  log.info(`  check    ${errors.length} error(s), ${warnings.length} warning(s)`);
}
