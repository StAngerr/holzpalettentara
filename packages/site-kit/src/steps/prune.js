// @ts-check
import fs from "node:fs/promises";
import path from "node:path";

/** @typedef {import("../context.js").BuildContext} BuildContext */

/**
 * Delete generated assets that no page, stylesheet or script referenced during
 * this build (looked up via asset()/image()/url()), so dist/ holds only what ships.
 * @param {BuildContext} ctx
 */
export async function pruneAssets(ctx) {
  if (!ctx.config.assets.prune) return { summary: "disabled" };
  const used = new Set(ctx.manifest.usedFiles());
  const unused = ctx.manifest.allFiles().filter((f) => !used.has(f));
  await Promise.all(unused.map((f) => fs.rm(path.join(ctx.config.paths.out, f), { force: true })));
  const names = [...ctx.manifest.entries.keys()].filter((name) => !ctx.manifest.used.has(name));
  return { summary: unused.length ? `removed ${unused.length} unreferenced file(s): ${names.join(", ")}` : "nothing unreferenced" };
}
