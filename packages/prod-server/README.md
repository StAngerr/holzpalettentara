# prod-server

Production-like local host for any built static site (any folder: site-kit `dist/`,
Vite, Astro, plain HTML…), plus a Lighthouse runner. Use it to see and measure
exactly what visitors would get from a CDN — before pushing or deploying.

It does not build or change files; it serves them the way a CDN delivers them:

| Behaviour | Detail |
|---|---|
| Compression | brotli (quality 11) or gzip by `Accept-Encoding`, for text, JS, CSS, SVG, JSON, XML; `Vary: Accept-Encoding`; computed once per file version and kept in memory, like an edge cache |
| Caching | HTML `max-age=0, must-revalidate`; content-hashed files (`name.1a2b3c4d.ext`) `max-age=31536000, immutable`; everything else 1 hour — or a host preset |
| Revalidation | strong, encoding-specific `ETag`, `Last-Modified`, `304 Not Modified` |
| Ranges | `206 Partial Content` (video seeking), `416` for invalid ranges |
| URLs | `/en` → `301 /en/`, `/en/` → `en/index.html`, optional clean URLs (`/about` → `about.html`), `404.html` with status 404, no path traversal |
| Protocol | HTTP/1.1, or `--http2`: HTTPS + HTTP/2 with a self-signed `localhost` certificate (generated once, kept in `.cache/prod-server/`) |
| Network | `--latency <ms>` delays every response, to feel the distance to an edge server |
| Headers | `X-Content-Type-Options: nosniff`; custom headers per URL pattern via the config file |
| Log | one line per request: status, protocol, path, raw → compressed size, time |

Files are re-read when they change on disk, so you can rebuild while it runs.

## Serve

```sh
prod-server [serve] [dir]            # default dir: dist, http://localhost:4300
prod-server dist --http2             # https://localhost:4300 over HTTP/2 (accept the certificate warning once)
prod-server dist --preset github-pages --latency 40
```

Presets (approximations of the hosts' documented behaviour):

| Preset | Cache-Control | Compression |
|---|---|---|
| `cdn` (default) | HTML revalidate · hashed files 1 year immutable · other 1 h | brotli + gzip |
| `github-pages` | `max-age=600` for every file | gzip |
| `no-cache` | `no-store` (every load is a cold load) | brotli + gzip |

## Measure

```sh
prod-server measure [dir]                       # "/" on mobile and desktop
prod-server measure dist --all --runs 3         # every index.html, median of 3 runs
prod-server measure dist --page /en/ --device mobile --min-score 90   # exit 1 if below 90
prod-server measure --page https://example.com/ # a live site (no local server)
```

Starts the server on a free port with the same options (`--http2`, `--preset`, `--latency` apply), runs
Lighthouse in headless Chrome (mobile: Lighthouse's default mobile emulation + simulated slow 4G; desktop:
its desktop preset), prints a table (scores, LCP, FCP, TBT, CLS, Speed Index, page weight) and writes HTML +
JSON reports to `.cache/prod-server/lighthouse/<time>/`. Needs Chrome/Chromium installed. Lighthouse
throttles itself, so leave `--latency` at 0 for comparable scores.

## Config file (optional)

`prod-server.config.mjs` in the working directory; CLI flags override it.

```js
export default {
  dir: "dist",
  port: 4300,
  http2: true,
  preset: "cdn",
  latency: 0,
  hashedPattern: "\\.[0-9a-f]{8,}\\.[a-z0-9]+$",       // content-hashed file names
  cacheControl: { other: "public, max-age=86400" },    // override parts of the preset
  compression: { threshold: 1024 },
  headers: [{ match: "/assets/**", headers: { "Access-Control-Allow-Origin": "*" } }],
  cleanUrls: true,
  notFound: "404.html",
  measure: { pages: ["/", "/en/"], formFactors: ["mobile"], runs: 3, minScore: 90 },
};
```

All options and types: `src/types.d.ts`.

## API

```js
import { startServer, measure, resolveOptions, loadConfigFile, PRESETS } from "prod-server";

const options = resolveOptions(await loadConfigFile(process.cwd()), { dir: "dist", port: 0 }, process.cwd());
const server = await startServer(options); // → { url, port, protocol, close() }
```

Standalone: no dependency on site-kit. Node 22.19+ (Lighthouse 13), ES modules, JSDoc types checked with
`npm run typecheck`.
