// @ts-check
import fs from "node:fs/promises";
import path from "node:path";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";
import browserslist from "browserslist";
import { browserslistToTargets, transform } from "lightningcss";
import { contentHash, formatBytes, hashedName, relativeUrl, toPosix, writeFile } from "../util.js";

/** @typedef {import("../context.js").BuildContext} BuildContext */

const EXTERNAL_URL = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/)/i;

/**
 * Compile each stylesheet entry: Tailwind (only classes found in @source files),
 * then Lightning CSS (minify, prefixes/fallbacks for the browserslist targets) while
 * rewriting url() references to the hashed asset files.
 * @param {BuildContext} ctx
 */
export async function buildStyles(ctx) {
  const { config, manifest } = ctx;
  const targets = browserslistToTargets(browserslist(undefined, { path: config.root }));
  const sizes = [];

  for (const [name, src] of Object.entries(config.styles.entries)) {
    const from = path.resolve(config.root, src);
    const source = await fs.readFile(from, "utf8");
    const compiled = await postcss([tailwindcss({ base: config.root, optimize: false })]).process(source, { from });

    // All generated files live directly in assets.outDir, so the output folder is known before hashing.
    const outDir = config.assets.outDir;
    const placeholder = path.posix.join(outDir, name);
    /** @type {Error[]} */
    const urlErrors = [];

    const { code } = transform({
      filename: from,
      code: Buffer.from(compiled.css),
      minify: true,
      targets,
      visitor: {
        Url(url) {
          const target = rewriteUrl(url.url, from, placeholder, ctx, urlErrors);
          return target === url.url ? url : { ...url, url: target };
        },
      },
    });
    if (urlErrors.length) throw new Error(`${src}: ${urlErrors.map((e) => e.message).join("; ")}`);

    const file = path.posix.join(outDir, hashedName(name, contentHash(code)));
    await writeFile(path.join(config.paths.out, file), code);
    manifest.set(name, { type: "style", file });
    sizes.push(`${name} ${formatBytes(code.length)}`);
  }
  return { summary: sizes.join(", ") || "no entries" };
}

/**
 * url() in source CSS is relative to the entry file. Anything inside the assets
 * folder is replaced by its hashed output; external/data URLs are left alone.
 * @param {string} value
 * @param {string} cssFile absolute source path
 * @param {string} outFile output path relative to the output dir
 * @param {BuildContext} ctx
 * @param {Error[]} errors
 */
function rewriteUrl(value, cssFile, outFile, ctx, errors) {
  if (EXTERNAL_URL.test(value)) return value;
  const [pathPart, suffix = ""] = value.split(/(?=[?#])/);
  const abs = path.resolve(path.dirname(cssFile), pathPart);
  const rel = toPosix(path.relative(ctx.config.paths.assets, abs));
  if (rel.startsWith("../") || path.isAbsolute(rel)) {
    errors.push(new Error(`url(${value}) is outside the assets folder`));
    return value;
  }
  try {
    return relativeUrl(outFile, ctx.manifest.use(rel).file) + suffix;
  } catch (e) {
    errors.push(/** @type {Error} */ (e));
    return value;
  }
}
