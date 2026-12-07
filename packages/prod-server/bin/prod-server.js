#!/usr/bin/env node
// @ts-check
import { parseArgs } from "node:util";
import { measure } from "../src/measure.js";
import { loadConfigFile, resolveOptions, CONFIG_FILE } from "../src/options.js";
import { startServer } from "../src/server.js";

const USAGE = `Usage: prod-server [serve] [dir] [options]     host a built site like a production CDN
       prod-server measure [dir] [options]     run Lighthouse against it (or against URLs)

Server options (serve and measure):
  --port <n>            default 4300 (measure always uses a free port)
  --host <name>         default localhost
  --http2               HTTPS + HTTP/2 with a self-signed localhost certificate
  --preset <name>       cdn (default) | github-pages | no-cache
  --latency <ms>        delay every response (distance to the edge)
  --no-compression      send everything uncompressed
  --quiet               no request log

Measure options:
  --page <path|url>     page to measure, repeatable (default "/"); absolute URLs measure a live site
  --all                 every index.html in the folder
  --device <d>          mobile | desktop | both (default both)
  --runs <n>            runs per page/device, the median is reported (default 1)
  --min-score <n>       exit 1 if a performance score is below n
  --out <dir>           report folder (default .cache/prod-server/lighthouse/<time>)

Defaults can be set in ${CONFIG_FILE} (see README).`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: "string" },
    host: { type: "string" },
    http2: { type: "boolean" },
    preset: { type: "string" },
    latency: { type: "string" },
    "no-compression": { type: "boolean" },
    quiet: { type: "boolean" },
    page: { type: "string", multiple: true },
    all: { type: "boolean" },
    device: { type: "string" },
    runs: { type: "string" },
    "min-score": { type: "string" },
    out: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

const [first, ...rest] = positionals;
const command = first === "serve" || first === "measure" ? first : "serve";
const dir = command === first ? rest[0] : first;
const cwd = process.cwd();

try {
  if (values.help) {
    console.log(USAGE);
  } else {
    const fromFile = await loadConfigFile(cwd);
    const pages = values.page || fromFile.measure?.pages || [];
    const onlyLiveUrls = command === "measure" && pages.length > 0 && pages.every((p) => /^https?:\/\//.test(p));
    const options = resolveOptions(
      fromFile,
      {
        dir,
        port: values.port === undefined ? undefined : Number(values.port),
        host: values.host,
        http2: values.http2,
        preset: /** @type {import("../src/types.js").PresetName | undefined} */ (values.preset),
        latency: values.latency === undefined ? undefined : Number(values.latency),
        log: values.quiet ? false : undefined,
        compression: values["no-compression"] ? { brotli: false, gzip: false } : undefined,
      },
      cwd,
      { requireDir: !onlyLiveUrls },
    );

    if (command === "serve") {
      const server = await startServer(options);
      const c = options.compression;
      console.log(
        `Serving ${options.dir}\n  ${server.url}  ·  ${server.protocol}  ·  preset ${options.preset}  ·  compression ${[c.brotli && "br", c.gzip && "gzip"].filter(Boolean).join("+") || "off"}${options.latency ? `  ·  +${options.latency} ms latency` : ""}` +
          (options.http2 ? "\n  Self-signed certificate: accept the browser warning once (Chrome: Advanced → Proceed)." : "") +
          "\n  Ctrl+C to stop.",
      );
    } else {
      const device = values.device || fromFile.measure?.formFactors?.join(",") || "both";
      const formFactors = /** @type {import("../src/types.js").FormFactor[]} */ (device === "both" ? ["mobile", "desktop"] : device.split(","));
      const minScore = values["min-score"] ?? fromFile.measure?.minScore;
      const { failed, outDir } = await measure(options, {
        pages,
        all: values.all ?? fromFile.measure?.all ?? false,
        formFactors,
        runs: Number(values.runs || fromFile.measure?.runs || 1),
        categories: fromFile.measure?.categories || ["performance", "accessibility", "best-practices", "seo"],
        minScore: minScore === undefined ? undefined : Number(minScore),
        outDir: values.out || fromFile.measure?.outDir,
      });
      console.log(`\nReports: ${outDir}`);
      if (failed.length) {
        console.error(`✖ performance below ${minScore}: ${failed.map((f) => `${f.url} (${f.formFactor}) ${f.scores.performance}`).join(", ")}`);
        process.exitCode = 1;
      }
    }
  }
} catch (e) {
  console.error(`\n✖ ${/** @type {Error} */ (e).message}`);
  process.exitCode = 1;
}
