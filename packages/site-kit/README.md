# site-kit

Reusable build pipeline for multilingual static sites. A site provides content
(`content/`), templates/CSS/JS (`src/`), source assets (`assets/`) and a
`site.config.mjs`; site-kit turns them into an optimised, hash-named `dist/`.

```
assets ─► styles ─► scripts ─► pages ─► seo ─► prune ─► check
sharp     Tailwind   esbuild    Nunjucks  sitemap  unused   links, h1,
SVGO      Lightning             × langs   robots   files    JSON-LD…
ffmpeg    CSS                   minify
```

```sh
site-kit build [--only assets,styles,scripts,pages,seo] [--no-check]
site-kit dev [--port 4173]      # build to .cache/site-kit/dev, live reload, watch
site-kit serve [--port 4173]    # serve dist/
site-kit check [--dist]
```

Programmatic API (`import … from "site-kit"`): `defineConfig`, `loadConfig`, `build`,
`check`, `dev`, `serve`, and each step (`processAssets`, `buildStyles`, `buildScripts`,
`renderPages`, `writeSeoFiles`, `pruneAssets`).

- Config options and types: `src/types.d.ts`; defaults: `src/config.js`.
- Template helpers (`asset`, `assetUrl`, `image`, `srcset`, `icon`, `url`, `json`, `nowrap`):
  `src/templating/environment.js`.
- Generic templates (document shell, SEO head, JSON-LD): `templates/site-kit/`.
- Full guide: `BUILD.md` in the root of the site repository that hosts this package
  (move it here when the package gets its own repository).

Node 22+, ES modules, JSDoc types checked with `npm run typecheck`.
