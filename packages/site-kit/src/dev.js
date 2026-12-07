// @ts-check
import path from "node:path";
import chokidar from "chokidar";
import { build } from "./build.js";
import { loadConfig } from "./config.js";
import { serve } from "./serve.js";
import { log } from "./util.js";

/**
 * Build, serve the output with live reload, and rebuild on every change to
 * src/, content/, assets/ or site.config.mjs. Processed assets are cached, so
 * rebuilds only re-encode files that actually changed.
 * @param {string} root
 * @param {{ port?: number }} [opts]
 */
export async function dev(root, { port = 4173 } = {}) {
  let config = await devConfig(root);
  await safeBuild(config);
  const server = serve(config.paths.out, { port, liveReload: true });

  const watched = [config.paths.src, path.dirname(config.paths.locales), config.paths.siteData, config.paths.assets, config.configFile];
  const watcher = chokidar.watch(watched, { ignoreInitial: true });
  /** @type {NodeJS.Timeout | undefined} */
  let timer;
  let running = Promise.resolve();

  watcher.on("all", (event, file) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      running = running.then(async () => {
        log.info(`\n${event} ${path.relative(root, file)}`);
        if (file === config.configFile) config = await devConfig(root);
        if (await safeBuild(config)) server.reload();
      });
    }, 150);
  });
  log.info("watching for changes… (Ctrl+C to stop)");
}

/**
 * Dev builds (inline source maps) go to <cache>/dev, never to the real output
 * folder, so dist/ only ever holds production builds.
 * @param {string} root
 */
async function devConfig(root) {
  const config = await loadConfig(root);
  return { ...config, paths: { ...config.paths, out: path.join(config.paths.cache, "dev") } };
}

/**
 * Build and report; a failing build keeps the server running with the last output.
 * @param {import("./types.js").ResolvedConfig} config
 * @returns {Promise<boolean>} whether the output was rebuilt
 */
async function safeBuild(config) {
  try {
    await build(config, { mode: "dev" }); // check problems are printed, page still reloads
    return true;
  } catch (e) {
    log.error(/** @type {Error} */ (e).message);
    return false;
  }
}
