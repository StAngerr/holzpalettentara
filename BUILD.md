# Build pipeline (site-kit)

This site is built by **site-kit**, a small reusable pipeline in `packages/site-kit/`.
It turns templates + content + source assets into a static, optimised `dist/` folder.
Each concern (templates, CSS, JS, assets, SEO files, checks) is a separate module, so the
same package can build the next sites — a new site only brings its own content, templates
and config.

```
 content/locales/*.json ─┐   (text per language)
 content/site.json ──────┤   (company facts)
 src/**/*.njk ───────────┤   (layout, sections, pages)
 src/styles/main.css ────┤
 src/scripts/main.js ────┤
 assets/** ──────────────┘   (original images, video, fonts — never modified)
            │
            ▼  npm run build   (site-kit, steps in this order)
   assets ─► styles ─► scripts ─► pages ─► seo ─► prune ─► check
            │
            ▼
 dist/index.html  dist/en/  dist/pl/  dist/fr/       (one folder per language)
 dist/assets/*.<hash>.(webp|jpg|svg|mp4|woff2|css|js)
 dist/sitemap.xml  dist/robots.txt
```

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Full production build: wipes `dist/`, runs every step, then checks the output. Fails (exit 1) on errors. |
| `npm run dev` | Builds into `.cache/site-kit/dev/`, serves it at <http://localhost:4173> with live reload and rebuilds on every change. Never touches `dist/`. |
| `npm run preview` | Full build, then serves `dist/` **like a production CDN** (brotli/gzip, immutable caching, ETag/304) at <http://localhost:4300> — see [Production-like preview & performance](#production-like-preview--performance-prod-server). |
| `npm run perf` | Full build, then Lighthouse (mobile + desktop) against that production-like server; prints scores/metrics and saves HTML reports. |
| `npm run serve` | Plain static server for `dist/` (no compression/caching headers; used internally by `dev`). |
| `npm run check` | Validates the locale files only (key parity, text lengths). `site-kit check --dist` also checks `dist/`. |
| `npm run build:assets` / `build:styles` / `build:scripts` / `build:pages` | Runs one step on top of the last build (handy while debugging a step). No wipe, no prune. Run a full build before committing. |
| `npm run typecheck` | TypeScript check of the pipeline code and the browser script (JSDoc types, no compile step). |
| `npm run deploy` | Full build, then publishes `dist/` to the `gh-pages` branch. |

Requirements: Node 22.19+ (`.nvmrc`), `npm install` once. `dist/` is committed: rebuild and commit it together with the source changes.

## Project layout

```
site.config.mjs            build config: base URL, languages, entries, asset options
content/
  site.json                non-translated facts → `site` in templates (name, email, address, EmailJS IDs…)
  locales/<lang>.json      all visible text of one language → top-level template variables
src/
  layouts/base.njk         site layout (extends site-kit/document.njk)
  pages/*.njk              one file = one page × every language
  sections/*.njk           page sections (hero, about, services…)
  partials/*.njk           header, footer, contact modal
  styles/main.css          CSS entry: Tailwind + fonts.css + site.css
  scripts/main.js          JS entry (ES module, may import npm packages)
assets/                    source assets, kept in original quality
packages/site-kit/         the reusable pipeline (could live in its own repo / npm package)
  bin/site-kit.js          CLI
  src/config.js            config loading, defaults, validation
  src/build.js             orchestrator (step order, --only, check)
  src/steps/assets.js      images, SVG, video, fonts → hashed files
  src/steps/styles.js      Tailwind → Lightning CSS
  src/steps/scripts.js     esbuild
  src/steps/pages.js       Nunjucks rendering per language, HTML minify
  src/steps/seo.js         sitemap.xml, robots.txt
  src/steps/prune.js       removes generated files nothing references
  src/templating/          Nunjucks environment + helpers (asset, image, icon, json…)
  src/check.js             content + output validation
  src/serve.js, src/dev.js static server with live reload, watch mode
  templates/site-kit/      generic templates: document shell, SEO head, JSON-LD
packages/prod-server/      standalone production-like host + Lighthouse runner (works for any static folder)
.cache/site-kit/           processed-asset cache, manifests, dev output (gitignored)
.cache/prod-server/        localhost certificate, Lighthouse reports (gitignored)
```

## The steps

All steps share one **manifest**: a map from a source name (`truck_epal.jpg`,
`fonts/x.woff2`, `main.css`) to the hashed file it produced. Templates and CSS
reference sources by name; the manifest resolves them and records what was used.

### 1. assets — `src/steps/assets.js`

Processes every file in `assets/` (except `assets.exclude`) into `dist/assets/`,
keeping sub-folders. Originals are never changed.

| Type | Tool | Output |
|---|---|---|
| jpg, png, webp, avif, tiff | [sharp](https://sharp.pixelplumbing.com) | WebP (default) in several widths (default 480/960/1600, never upscaled), EXIF rotation applied, metadata stripped |
| svg | [SVGO](https://svgo.dev) (`preset-default`, multipass) | minified SVG, path precision per `floatPrecision` |
| mp4, mov, webm | ffmpeg ([ffmpeg-static](https://github.com/eugeneware/ffmpeg-static)) | H.264 MP4, max width, CRF, no audio by default, `+faststart` so it streams before fully loaded |
| anything else (woff2…) | copy | unchanged |

Every output file gets a content hash in its name (`logo.49e28150.svg`), so files can be
cached forever and change name only when their content changes. Results are cached in
`.cache/site-kit/assets/` by source content + options + tool version: a rebuild only
re-encodes files that actually changed (the 67 s hero video takes ~13 s once, then 0).

Per-file options go in `assets.overrides` (key = path relative to `assets/`), e.g. the
og:image stays JPEG at 1200px, the map SVG uses 1 decimal.

Current result: 46.9 MB of sources → 6.7 MB of output (video 40.4 MB → 5.9 MB, hero PNG
3.7 MB → 10–45 KB per size, map SVG 249 KB → 60 KB).

### 2. styles — `src/steps/styles.js`

For each entry in `styles.entries`:

1. **Tailwind CSS v4** at build time (`@tailwindcss/postcss`). `@import "tailwindcss" source(none)`
   plus explicit `@source` globs in `main.css` mean only classes that appear in
   `src/**/*.njk` and `src/scripts/**/*.js` are generated (no runtime compiler in the browser).
2. **Lightning CSS**: minifies, adds prefixes/fallbacks for the browserslist targets, and
   rewrites every `url(...)` that points into `assets/` to the hashed file (paths are
   relative to the CSS entry's folder, e.g. `url("../../assets/fonts/x.woff2")`).

Custom CSS in `site.css` is unlayered, so it wins over Tailwind utilities (same as before
the build-time switch). Fonts are self-hosted from `assets/fonts/` (`fonts.css`); there is
no request to Google Fonts.

### 3. scripts — `src/steps/scripts.js`

[esbuild](https://esbuild.github.io) bundles each entry in `scripts.entries` with its npm
imports (here: `@emailjs/browser`), minifies it and transpiles for the same browserslist
targets as the CSS. Output: `dist/assets/main.<hash>.js` (IIFE, loaded with `defer`).
Dev builds add an inline source map.

Page data reaches the script through a JSON block, not string-pasted tokens:
`<script type="application/json" id="site-data">{{ {...} | json }}</script>`.
Behaviour is wired with `data-` attributes (`data-contact-open`, `data-contact-close`,
`data-contact-type`) instead of inline `onclick`.

### 4. pages — `src/steps/pages.js`

Every `.njk` file in `src/pages/` is rendered with [Nunjucks](https://mozilla.github.io/nunjucks/)
once per language: `index.njk` → `dist/<lang path>/index.html`, `about.njk` →
`dist/<lang path>/about/index.html`. Then the HTML is minified
([html-minifier-terser](https://github.com/terser/html-minifier-terser); `<!--! … -->` comments are kept).

Template lookup order: the site's `src/` first, then `packages/site-kit/templates/`.
A site overrides a kit template by creating the same path under `src/` (e.g. `src/site-kit/json-ld.njk`).

**Safety:** output is HTML-escaped automatically (translators can write `"`, `<`, `&`),
undefined variables fail the build (`throwOnUndefined`), and data for `<script>` blocks
goes through the `json` filter.

**Variables** available in every template:

| Variable | Content |
|---|---|
| every top-level key of `content/locales/<lang>.json` | `meta`, `nav`, `hero`, `about`, … — e.g. `{{ about.p1 }}` |
| `site` | `content/site.json` |
| `page` | `{ name, lang, locale, outputPath, url, isDefaultLanguage }` |
| `languages` | all languages with `url` (absolute), `href` (relative from this page), `label`, `current` |
| `siteUrl` | `baseUrl` from the config |
| `build` | `{ year, mode }` |

**Helpers:**

| Helper | Example | Result |
|---|---|---|
| `asset(name)` | `{{ asset('logo.svg') }}` | relative URL of the hashed file |
| `assetUrl(name)` | `{{ assetUrl(site.socialImage) }}` | absolute URL (og:image, JSON-LD) |
| `image(name, attrs)` | `{{ image('truck_epal.jpg', { alt: t.alt, sizes: "384px", class: "…", loading: "lazy" }) }}` | `<img>` with `src`, `srcset`, `sizes`, `width`, `height`, `decoding="async"`; **alt is required** (`alt: ""` for decorative) |
| `srcset(name)` | `{{ srcset('photo.jpg') }}` | `"a-480w.webp 480w, …"` |
| `icon(name, classes)` | `{{ icon('check', 'mt-1 text-[#0C2556]') }}` | inline SVG from `icons.packages` (Font Awesome names, kebab-case); sized by the `.icon` CSS rule |
| `url(path)` | `{{ url('en/') }}` | relative link to another page |
| `json` filter | `{{ data \| json }}` | JSON safe inside `<script>` |
| `nowrap` filter | `{{ "64739 Höchst" \| nowrap }}` | spaces → non-breaking spaces |

**Generic templates** in `packages/site-kit/templates/site-kit/`:
`document.njk` (doctype, `<html lang>`, blocks `head`, `bodyAttributes`, `body`),
`head.njk` (title, description, robots, canonical, hreflang + x-default, Open Graph incl.
`og:locale:alternate`, Twitter card, favicon, theme colour — the CLAUDE.md SEO rules),
`json-ld.njk` (Organization + WebPage from `site.*` and the locale's `schema.*` keys).

### 5. seo — `src/steps/seo.js`

Writes `dist/sitemap.xml` (every page × language with hreflang alternates and x-default)
and `dist/robots.txt` (with the sitemap URL). No `lastmod`/`priority`: Google ignores
priority, and "date of the last build" would be inaccurate.

### 6. prune — `src/steps/prune.js`

Deletes generated assets that no page, stylesheet or script referenced, so `dist/`
contains only what ships. Unused sources can stay in `assets/`.

### 7. check — `src/check.js`

Runs after every full build (and via `npm run check`).

- **Errors** (build fails): locale files with different key sets, `<html lang>` mismatch,
  not exactly one `<h1>`, invalid JSON-LD/JSON, inline script syntax errors, leftover
  `{{`/`{%`, `<img>` without `alt`, any local `src`/`href`/`srcset`/`poster`/`data`/`url()`
  or language-switch link that points to a missing file.
- **Warnings**: text lengths outside `check.lengths` (meta title 50–60, description 150–160),
  empty strings, `<img>` without width/height.

## Production-like preview & performance (prod-server)

`packages/prod-server/` is a second, independent tool: it doesn't build anything and doesn't know about
site-kit — it hosts any built folder the way a CDN delivers it, so what you see and measure locally is what
visitors get. Full reference: `packages/prod-server/README.md`.

```
dist/ ──► prod-server ──► brotli/gzip · Cache-Control (hashed = 1 year immutable, HTML = revalidate)
                          ETag/304 · ranges · /en → /en/ · 404.html · optional HTTPS + HTTP/2 · latency
                     └──► measure: Lighthouse in headless Chrome → table + HTML/JSON reports
```

```sh
npm run preview                                   # build + serve at http://localhost:4300
npx prod-server dist --http2                      # same over HTTPS + HTTP/2 (accept the certificate once)
npx prod-server dist --preset github-pages        # how GitHub Pages would serve it (max-age=600, gzip only)
npm run perf                                      # build + Lighthouse on "/" (mobile + desktop)
npx prod-server measure dist --all --runs 3       # every language page, median of 3 runs
npx prod-server measure dist --min-score 90       # exit code 1 if performance < 90 (CI gate)
npx prod-server measure --page https://holzpalettentara.de/   # compare with the live site
```

Reports land in `.cache/prod-server/lighthouse/<time>/` (open the `.html` files in a browser).
Defaults can be put in an optional `prod-server.config.mjs` at the project root.

## Configuration — `site.config.mjs`

```js
import { defineConfig } from "site-kit";

export default defineConfig({
  baseUrl: "https://example.com/",            // trailing slash
  languages: [                                 // first = default (root, x-default)
    { code: "de", locale: "de_DE", path: "", label: "DE" },
    { code: "en", locale: "en_US", path: "en/", label: "EN" },
  ],
  paths: { /* src, pages, locales, siteData, assets, out, cache — defaults shown in the layout above */ },
  assets: {
    outDir: "assets",                          // folder in dist for all generated files
    prune: true,
    exclude: ["drafts/**"],                    // never processed
    images: { format: "webp", quality: 80, widths: [480, 960, 1600] },
    svg: { floatPrecision: 3 },
    video: { enabled: true, maxWidth: 1280, crf: 30, preset: "slow", audio: false },
    overrides: { "hero.jpeg": { format: "jpeg", widths: [1200] } },
  },
  styles: { entries: { "main.css": "src/styles/main.css" } },
  scripts: { entries: { "main.js": "src/scripts/main.js" } },
  pages: { minify: true },
  icons: { packages: ["@fortawesome/free-solid-svg-icons"] },
  seo: { sitemap: true, robots: true, robotsExtra: [] },
  check: { lengths: { "meta.title": [50, 60], "meta.description": [150, 160] } },
});
```

All options and their types: `packages/site-kit/src/types.d.ts`. Defaults: `src/config.js`.

## One toolchain

- **Node 22.19+ (Lighthouse 13), ES modules everywhere** (`"type": "module"`), npm workspaces (`packages/*`):
  `site-kit` (build) and `prod-server` (host + measure) are separate packages with their own dependencies.
- **One browser target list** — `browserslist` in `package.json` (`defaults`) — drives both
  Lightning CSS and esbuild, so CSS and JS support the same browsers.
- **Types without a compile step**: all JavaScript is annotated with JSDoc and checked by
  TypeScript 6 (`npm run typecheck`): both packages with Node types, the browser script with DOM types.
- Third-party code is pinned to what the site used before: `@emailjs/browser` 4.x,
  Font Awesome Free 6.7.2 icons. Nothing loads from CDNs at runtime any more.

## Common tasks

- **Change text**: edit the key in all four `content/locales/*.json` files (DE first).
  `npm run check` reports missing keys.
- **Add an image**: drop the original into `assets/`, use `{{ image('name.jpg', { alt: …, sizes: … }) }}`.
- **Add an icon**: `{{ icon('truck-fast') }}` — any name from fontawesome.com/icons (Free, solid).
- **Add a section**: create `src/sections/x.njk`, include it from `src/pages/index.njk`,
  give it an `id` + `aria-labelledby`, add its texts to every locale file.
- **Add a page**: create `src/pages/x.njk` extending `layouts/base.njk` → `/x/`, `/en/x/`, … and sitemap entries.
- **Add a language**: add it to `languages` in `site.config.mjs` and create
  `content/locales/<code>.json` with the same keys. hreflang, the language switcher,
  `og:locale:alternate` and the sitemap follow automatically.

## Starting a new site with site-kit

1. Copy `packages/site-kit/` and `packages/prod-server/` (later: depend on them from their own repo or npm instead).
2. Create `package.json` with `"type": "module"`, `"workspaces": ["packages/*"]`, the
   `site-kit` and `prod-server` dev dependencies, the scripts above and a `browserslist` field.
3. Write `site.config.mjs`, `content/site.json`, `content/locales/<lang>.json`.
4. Create `src/layouts/base.njk` extending `site-kit/document.njk`, pages in `src/pages/`,
   `src/styles/main.css` (Tailwind import + `@source` globs), `src/scripts/main.js`.
5. Put source assets into `assets/`, then `npm install && npm run dev`.

## Notes

- `npm audit` reports `braces@3.0.3` (deep brace-pattern DoS, no patched release) through
  Nunjucks' optional watcher and gh-pages. Both only see the project's own fixed globs, so
  there's no untrusted input path; revisit when a fixed version exists.
- Partial builds (`--only`) don't remove old hashed files; the next full build cleans `dist/`.
- The legacy root `index.html` / `index-en.html` are not part of the build.
