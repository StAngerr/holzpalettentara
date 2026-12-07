// @ts-check
import path from "node:path";
import { Manifest } from "./manifest.js";

/** @typedef {import("./types.js").ResolvedConfig} ResolvedConfig */

/**
 * Shared state for one build run, passed to every step.
 * @param {ResolvedConfig} config
 * @param {{ mode?: "build" | "dev" }} [opts]
 */
export function createContext(config, { mode = "build" } = {}) {
  return {
    config,
    mode,
    manifest: new Manifest(),
    /** Absolute folder for generated assets, CSS and JS (e.g. dist/assets). */
    assetsOut: path.join(config.paths.out, config.assets.outDir),
    /** Manifest of the last build into this output folder, so single steps (`--only styles`) can run on their own. */
    manifestFile: path.join(config.paths.cache, `manifest.${path.basename(config.paths.out)}.json`),
  };
}

/** @typedef {ReturnType<typeof createContext>} BuildContext */
