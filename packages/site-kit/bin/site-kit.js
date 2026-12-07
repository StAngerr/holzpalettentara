#!/usr/bin/env node
// @ts-check
import { parseArgs } from "node:util";
import { build, report } from "../src/build.js";
import { check } from "../src/check.js";
import { loadConfig } from "../src/config.js";
import { dev } from "../src/dev.js";
import { serve } from "../src/serve.js";

const USAGE = `Usage: site-kit <command> [options]

Commands:
  build                 full build into the output folder, then check it
    --only a,b          run only these steps on top of the last build
                        (assets, styles, scripts, pages, seo)
    --no-check          skip the output check
  dev [--port 4173]     build, serve with live reload, rebuild on changes
  serve [--port 4173]   serve the output folder as it is
  check [--dist]        validate locale files (and the built output with --dist)`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    only: { type: "string" },
    port: { type: "string" },
    dist: { type: "boolean" },
    "no-check": { type: "boolean" },
    help: { type: "boolean", short: "h" },
  },
});

const [command] = positionals;
const root = process.cwd();
const port = values.port ? Number(values.port) : 4173;

try {
  if (values.help || !command) {
    console.log(USAGE);
  } else if (command === "build") {
    const config = await loadConfig(root);
    const only = /** @type {import("../src/types.js").StepName[] | undefined} */ (values.only?.split(",").map((s) => s.trim()));
    const { errors } = await build(config, { only, check: !values["no-check"] });
    process.exitCode = errors.length ? 1 : 0;
  } else if (command === "dev") {
    await dev(root, { port });
  } else if (command === "serve") {
    const config = await loadConfig(root);
    serve(config.paths.out, { port });
  } else if (command === "check") {
    const config = await loadConfig(root);
    const result = await check(config, { dist: values.dist });
    report(result);
    process.exitCode = result.errors.length ? 1 : 0;
  } else {
    console.error(`Unknown command "${command}"\n\n${USAGE}`);
    process.exitCode = 1;
  }
} catch (e) {
  console.error(`\n✖ ${/** @type {Error} */ (e).message}`);
  process.exitCode = 1;
}
