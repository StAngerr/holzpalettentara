// @ts-check
import path from "node:path";
import * as esbuild from "esbuild";
import browserslist from "browserslist";
import browserslistToEsbuild from "browserslist-to-esbuild";
import { contentHash, formatBytes, hashedName, writeFile } from "../util.js";

/** @typedef {import("../context.js").BuildContext} BuildContext */

/**
 * Bundle each script entry with its npm imports, minify it and transpile it for
 * the same browserslist targets the CSS uses.
 * @param {BuildContext} ctx
 */
export async function buildScripts(ctx) {
  const { config, manifest, mode } = ctx;
  const target = browserslistToEsbuild(browserslist(undefined, { path: config.root }));
  const sizes = [];

  for (const [name, src] of Object.entries(config.scripts.entries)) {
    let result;
    try {
      result = await esbuild.build({
        entryPoints: [path.resolve(config.root, src)],
        absWorkingDir: config.root,
        bundle: true,
        minify: true,
        format: "iife",
        platform: "browser",
        target,
        charset: "utf8",
        legalComments: "eof",
        sourcemap: mode === "dev" ? "inline" : false,
        write: false,
        logLevel: "silent",
      });
    } catch (e) {
      const failure = /** @type {esbuild.BuildFailure} */ (e);
      const messages = await esbuild.formatMessages(failure.errors || [], { kind: "error" });
      throw new Error(`${src}:\n${messages.join("\n") || failure.message}`);
    }
    const code = result.outputFiles[0].contents;
    const file = path.posix.join(config.assets.outDir, hashedName(name, contentHash(code)));
    await writeFile(path.join(config.paths.out, file), code);
    manifest.set(name, { type: "script", file });
    sizes.push(`${name} ${formatBytes(code.length)}`);
  }
  return { summary: sizes.join(", ") || "no entries" };
}
