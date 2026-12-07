---
name: preview
description: Build the site and open it locally to check a change visually. Serves dist/ at the web root (/, /en/, /pl/, /fr/) and checks DE plus other languages at desktop and mobile widths. Use to run, start, screenshot or visually verify the site.
argument-hint: "[what to look at, e.g. 'supplier section on mobile']"
allowed-tools: Read Bash Grep Glob
---

Build and visually verify the site. Focus: $ARGUMENTS

## 1. Build

```bash
npm run build
```

The build ends with `check N error(s), M warning(s)`. Stop and fix any errors (broken references,
undefined template variables, invalid JSON-LD…) before looking at the result.

## 2. Serve

`.claude/launch.json` defines:

- `site` — `prod-server serve dist` on port 4173: serves `dist/` at `/` like a production CDN (brotli/gzip,
  immutable caching for hashed files, ETag/304, video ranges). The server log shows every request with its
  raw → compressed size.
- `dev` — `site-kit dev` on port 4180: builds into `.cache/site-kit/dev/`, live-reloads and rebuilds on every
  change in `src/`, `content/`, `assets/` or `site.config.mjs`. Doesn't touch `dist/`.

In the Claude desktop app, open one with `preview_start` (name `site` or `dev`). Elsewhere run
`npm run preview` (or `npm run dev`) in the background and open the printed URL.

Don't open `dist/index.html` via `file://`; `<object>` SVGs behave differently there.

## 3. Check

For every page you changed, check DE (`/`) and at least one of `/en/` `/pl/` `/fr/`. French and German strings
are the longest.

| Width | Why |
|---|---|
| 1440 (desktop) | Fixed transparent header → solid on scroll, hero video, 2-column services grid, sticky about portrait |
| 1024 / 768 (tablet) | Header turns sticky and stacks, and the nav scrolls horizontally. Overrides in `src/styles/site.css` kick in |
| 375 (mobile) | Hero shows the blurred image instead of video, services stack to 1 column, footer button goes full width |

Things that break most often:
- text overflowing the fixed-height service cards (`h-72`) or the header nav;
- mobile overrides that select Tailwind class names (for example `#services .grid.grid-cols-2`) no longer matching
  after a markup change;
- a Tailwind class that only appears in a locale file or a string built at runtime: Tailwind only generates
  classes found in `src/**/*.njk` and `src/scripts/**/*.js`;
- language dropdown: switching should land on the same page in the other language.

Opening the contact modal is fine. **Don't submit the contact form**: it sends a real email through EmailJS.
To test the form UI, first replace `window.fetch` with a stub that rejects (error path) or resolves
`new Response("OK")` (success path), and verify the replacement took effect before submitting.

## 4. Performance (when the change can affect it)

New images, video, fonts, scripts or layout above the fold: run `npm run perf` (build + Lighthouse on `/`,
mobile and desktop; `npx prod-server measure dist --all` for every language). Compare with the baseline in
`CLAUDE.local.md` and report score or LCP/CLS/weight regressions. Reports: `.cache/prod-server/lighthouse/`.

## 5. Clean up

Reset any emulated viewport to desktop, and stop the server if you started it outside the Browser pane.
Report what you checked, at which widths and in which languages, with screenshots of anything that looks broken.
