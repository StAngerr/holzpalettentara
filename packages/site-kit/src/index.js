// @ts-check
// Public API of site-kit. The CLI (bin/site-kit.js) is a thin wrapper around these.
export { defineConfig, loadConfig } from "./config.js";
export { build, STEPS } from "./build.js";
export { check } from "./check.js";
export { dev } from "./dev.js";
export { serve } from "./serve.js";
export { processAssets } from "./steps/assets.js";
export { buildStyles } from "./steps/styles.js";
export { buildScripts } from "./steps/scripts.js";
export { renderPages } from "./steps/pages.js";
export { writeSeoFiles } from "./steps/seo.js";
export { pruneAssets } from "./steps/prune.js";
