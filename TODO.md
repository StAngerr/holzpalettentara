# TODO

Findings from the 2026-09-28 codebase review. Nothing here is fixed yet. Tick items off or delete them once done.

Tags: **[needs input]** = blocked on real business data or a decision.

## Completion review — 2026-12-06

Prioritised, explained version of everything still open: `NEXT-STEPS.md` (legal pages, cookie-banner decision,
accessibility, search, speed, form, ownership, client checklist). New facts measured on the live site that day:

- [ ] `http://` still answers 200 (Always Use HTTPS is off); `www` serves a second copy (no redirect).
- [ ] All assets, including fingerprinted ones, are served with `Cache-Control: public, max-age=0, must-revalidate`.
- [ ] The MP4 ignores Range requests (always 200 with the full 5.9 MB): test playback in Safari.
- [ ] Mobile Lighthouse runs still transfer 0.5–2 MB of the hidden hero video.
- [ ] 404s return an empty body; `/favicon.ico` is 404; no security headers (HSTS, nosniff, referrer-policy).
- [x] The old GitHub Pages copy is still online with its canonical on the never-registered `holzpalettentara.de`.
  → Unpublished 2026-12-07 (Settings → Pages → Unpublish site; both URLs answer 404). `gh-pages` branch kept.
- [ ] Contrast below 4.5:1: `text-green-600` success message (3.3:1) and `text-red-500` asterisk (3.8:1).
- [ ] Header nav order no longer matches the page (`#about` is first in the nav, last on the page).
- [ ] Form enquiries go browser → EmailJS (US servers) → a private Gmail inbox; switch the recipient to the
  IONOS mailbox and accept EmailJS's DPA. No privacy notice at the form.
- [ ] The Cloudflare account hosting the site and DNS is the developer's personal account; agree ownership/access.
- [x] Nothing since commit `6289d3a` is committed (81 changed paths). → Committed and pushed to `main` 2026-12-07.
- No cookies are set (also none by Cloudflare) and there is no third-party request on page view: no banner needed.
- Live Lighthouse: performance 92–99 mobile / 100 desktop, accessibility 88, best practices 100, SEO 100.

## Launch status — 2026-11-24

Hosting is Cloudflare Workers (`wrangler.jsonc`), domain is the client's `holz-paletten-tara.de` (IONOS).
Supersedes the GitHub-Pages/CNAME and "domain doesn't exist" items further down. See `DOMAIN-SETUP.md`.

- [x] **Name servers switched at IONOS** to `magnolia.ns.cloudflare.com` + `thomas.ns.cloudflare.com` — 2026-11-25.
  Zone active; email records (MX, SPF, DMARC, DKIM, autodiscover) verified unchanged from outside.
- [x] **Site live on `https://holz-paletten-tara.de` and `www`** (`npx wrangler deploy`, custom domains, valid
  certificate) — 2026-11-25.
- [ ] Turn on **Always Use HTTPS** in Cloudflare (SSL/TLS → Edge Certificates); plain `http://` still answers 200.
- [ ] Confirm with the client that email works in both directions after the switch.
- [ ] **Real contact email:** `content/site.json` still shows `info@holzpalettentara.de`, which cannot receive
  mail. Replace with the client's IONOS address (footer, form fallback, JSON-LD). **[needs input]**
- [ ] `npm run deploy` and the `/deploy` skill still publish to GitHub Pages; rework them for
  `wrangler deploy`. Pages is unpublished (2026-12-07): don't run the old deploy, a push to `gh-pages` may
  republish it.
- [ ] Add a Cloudflare `_headers` file (1-year cache for hashed assets) and a `404.html` to the build.
- [ ] Search Console + Bing Webmaster Tools for `holz-paletten-tara.de`, submit `sitemap.xml`.

## SEO review — 2026-10-19

Ranking-focused review of the built pages (Lighthouse SEO 100, perf 99/100, a11y 88). Items already listed
below (Impressum, product section, meta lengths, zoom, select label, mobile video, favicon…) are not repeated.

- [ ] **The domain doesn't exist yet: nothing can rank.** `holzpalettentara.de` returns NXDOMAIN from Cloudflare
  and Google DNS (checked 2026-10-19), yet every canonical, hreflang, og:url, sitemap and JSON-LD URL points
  there. The only live copy, `stangerr.github.io/holzpalettentara/`, is an older build (3 Oct, Tailwind CDN)
  whose canonicals point at that non-existent domain. Register/connect the domain, deploy the current build
  with HTTPS on a suitable host, then verify it in Google Search Console + Bing Webmaster Tools and submit
  `sitemap.xml`. **[needs input]**
- [ ] **Target the real location.** Titles/descriptions say „Westdeutschland“, the business is in Höchst im
  Odenwald (Südhessen); local B2B searches use places („Paletten kaufen Darmstadt“, „Palettenhandel Odenwald“,
  „Europaletten Rhein-Main“). Agree a keyword set (also the CLAUDE.md list, which still says
  „Paletten Westdeutschland“), then rewrite titles/descriptions/headings in all languages. **[needs input]**
- [ ] **Hero has only a slogan H1 and a button.** Add a one-to-two sentence subline with products, location and
  delivery area; make section headings descriptive („Palettenhandel für Industrie, Handel und Logistik“
  instead of „Unsere Leistungen“).
- [ ] **One URL per language can only rank for one intent.** Once facts are confirmed, add pages for the main
  intents: Europaletten (types, grades, dimensions, quantities, delivery, quote CTA), other pallet types
  actually sold, **Paletten-Ankauf** (the company buys pallets too — sellers search „Paletten verkaufen /
  Ankauf“), and the supplier page split out of the landing page. site-kit already builds every
  `src/pages/*.njk` in all languages and adds it to the sitemap. **[needs input]**
- [ ] **Local presence and citations:** Google Business Profile (category pallet supplier, photos, reviews), and
  consistent name/address/phone entries on wlw.de (main German B2B supplier search), Europages, Gelbe Seiten,
  Das Örtliche, 11880 and the IHK member directory. Ask existing customers for Google reviews. **[needs input]**
- [ ] **Phone number is missing everywhere** (site, JSON-LD, future GBP). Local ranking relies on consistent
  name/address/phone, and B2B buyers call. Add it to `content/site.json` once known. **[needs input]**
- [ ] **Richer structured data:** `LocalBusiness` instead of plain `Organization`, with `telephone`, `geo`,
  `openingHoursSpecification`, `sameAs` (GBP, wlw, LinkedIn), `founder`, and later `BreadcrumbList` +
  product/offer data on product pages. Only with confirmed facts.

## Review additions — 2026-10-17

Recommendations from a fresh source/build review and local DE/FR desktop/mobile/tablet preview. No site fixes were applied. Production DNS, Pages account settings, email delivery and search indexing were not reverified. Existing deployment claims below should be rechecked before acting.

### Launch and business decisions

- [x] *(Resolved: production runs on Cloudflare Workers since 2026-11-25; GitHub Pages unpublished 2026-12-07.)* **Confirm commercially suitable production hosting before changing Pages settings.** GitHub Pages restricts sites primarily facilitating commercial transactions; a sales-focused quotation site should not assume it is permitted simply because it has no checkout. Choose a suitable host or obtain clear confirmation. This decision takes precedence over the older Pages branch/CNAME tasks below. [GitHub policy](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). **[needs input]**
- [ ] **Add owner-approved Impressum and privacy information**, with persistent footer links and privacy information at the inquiry form. Inventory actual hosting, EmailJS, CDN/font, analytics and storage data flows; decide consent behavior from those facts. Do not assume a banner or blanket consent checkbox is always required. **[needs input]**
- [ ] **Confirm B2B versus B2C scope and BFSG applicability.** The current form offers private customers despite the B2B positioning. Establish the real audience and assess applicable obligations/exemptions. Build accessibility into implementation regardless. **[needs input]**
- [ ] **Verify technical/compliance claims in all translations.** Check pallet load terminology and conditions against actual product specifications; confirm EPAL/licence claims, availability promises, sourcing territories, and EUTR/EUDR wording with the business. **[needs input]**
- [ ] **Agree ownership and lead handling:** business-owned domain/hosting/mail/recovery access, monitored inquiry recipient, actual response expectations, renewals and maintenance. **[needs input]**

### Buyer journey and design

- [ ] **Add a buyer-focused product section before the long company introduction:** available pallet types, photos, dimensions, condition/grades, treatment where relevant, minimum quantities, delivery/collection and quotation actions. Publish only confirmed facts. **[needs input]**
- [ ] **Clarify the hero offer and CTA.** Show products, audience and genuine coverage; use a quotation action such as `Angebot anfragen` and a secondary product link. Shorten generic assurances in the company copy.
- [ ] **Separate buyer and supplier journeys.** Give buyers an ordering/quotation process; consider moving detailed supplier onboarding to its own page. Carry inquiry intent/product selection into the form.
- [ ] **Clarify the map's meaning.** Distinguish delivery area, sourcing partners and actual business premises; `Standorte` currently implies locations not established by the text.
- [ ] **Add a concise buyer FAQ** using real questions about quantities, conditions, delivery/collection, treatment and quotations; do not invent policies or stock guarantees. **[needs input]**
- [ ] **Fix mobile partner-section gutters.** At 375px, `#partners` keeps 80px horizontal padding and has only about 200px of usable content width.
- [ ] **Simplify mobile navigation and desktop spacing.** At 375px the sticky header is about 140px tall (and since 2026-10-17 it really stays pinned — before, `overflow-x: hidden` on `body` broke sticky) and navigation scrolls horizontally; desktop labels also wrap. Use a compact accessible mobile menu and fewer primary links.
- [ ] **Improve service/product card readability.** Prefer comparable aligned cards with text outside photos and flexible heights; check longest translations and zoom.

### Contact, accessibility and resilience

- [ ] **Make the form match a real quotation:** contact person, company if relevant, email, product, approximate quantity and postcode; optional phone/date/message as appropriate. Company mode currently loses the contact name and asks for a website. Confirm essential fields with sales. **[needs input]**
- [ ] **Add a direct contact fallback and robust form states.** Partly done 2026-10-17: any send failure (EmailJS error/quota, missing SDK, offline, 20 s timeout) and the 3-per-day limit now show a direct-email box (`#contactFallback`, info@holzpalettentara.de) and keep the input; the button is disabled while sending. Still open: keep the success confirmation visible instead of auto-closing after 2.5 s; test actual receipt with an agreed test inbox before launch; **confirm with EmailJS support whether over-quota sends return an error or a silent 200** (if silent, quota exhaustion loses inquiries without any fallback) and make sure the 80/95/100 % quota emails reach a monitored inbox. **[needs input]**
- [ ] **Complete accessibility beyond the existing modal/zoom tasks:** skip link, visible focus, translated selector label, announced form status/errors, appropriate autocomplete, hidden decorative shadow numbers/icons, and accurate alt text (the retail image is a handshake, not the warehouse described in its alt).
- [ ] **Provide reduced-motion behavior and a video pause/stop option if autoplay remains.** **Measured 2026-10-18 (`npm run perf`): phones download the whole 5.9 MB hero video although it is hidden** (mobile page weight 5.5 MB vs ~0.4 MB without it). Fix candidate: `media="(min-width: 640px)"` on the video `<source>` (or set the source from JS only on wide screens).

### SEO, build and ongoing operation

- [ ] **Keep rendered language URLs, but add ordinary language links** with readable language names, no-JS operation and equivalent-page routing. Retain self-canonicals and reciprocal hreflang; use shared locale/route data for sitemap and head tags. Have translations reviewed by native/domain-aware reviewers. **[needs input: language support]**
- [ ] **Review project SEO rules before optimizing mechanically.** Google ignores meta keywords and sitemap priority/changefreq; title/description lengths are editorial targets, not hard ranking limits. Use accurate significant-update lastmod values, not every build date. Missing robots/sitemap is not automatically an indexing block. Decorative images need empty alt, not keywords. Sources: [meta tags](https://developers.google.com/search/docs/crawling-indexing/special-tags), [snippets](https://developers.google.com/search/docs/appearance/snippet), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
- [x] **Use context-specific escaping/serialization for translations** — site-kit pipeline, 2026-10-17: Nunjucks auto-escapes HTML, JSON-LD and JS data go through the `json` filter, undefined variables and missing locale files fail the build.
- [ ] **Document a reproducible workflow** and refresh stale AGENTS/CLAUDE architecture instructions. Partly done (site-kit pipeline, 2026-10-17): `BUILD.md` documents the pipeline, checks run in `npm run build`/`npm run check`, `.agents/skills` are plain copies of `.claude/skills` (no `.Codex` paths). Still open: the tracked CLAUDE.md and AGENTS.md "Architecture"/"Development" sections.
- [ ] **Plan production redirects, real 404s, TLS, caching, preview protection and rollback** for the chosen host. Preserve mail DNS and verify receiving-mailbox configuration.
- [ ] **Establish measurement and maintenance:** Search Console, eligible/accurate Business Profile, completed inquiries and qualified leads, response times, privacy-reviewed analytics if needed, and periodic delivery/content/dependency checks. Never put personal form content in analytics events.
- [ ] **Consider distinct product/service pages after the launch essentials.** Create pages only for real, sufficiently detailed offerings and search intent; avoid thin town pages or an unmaintained blog.

## High — affects the live site

- [x] *(Done: Pages source is `gh-pages` / (root), checked 2026-12-07.)* **Point GitHub Pages at the `gh-pages` branch.** Settings → Pages is set to *Deploy from a branch:
  `main` / (root)*, so https://stangerr.github.io/holzpalettentara/ serves the **legacy root `index.html`**
  (DE/EN only). `npm run deploy` publishes the real 4-language build to `gh-pages`, which nothing serves.
  Switch to `gh-pages` / (root).
- [x] **Deploy `robots.txt` and `sitemap.xml`** — site-kit pipeline, 2026-10-17: generated into `dist/` by the seo step.
- [x] **Regenerate `sitemap.xml`** — site-kit pipeline, 2026-10-17: built from the config (all pages × languages, hreflang alternates + x-default; no lastmod rather than an inaccurate one).
- [ ] **Replace placeholder contact data** (now in `content/site.json`) **[needs input]**
  - [x] mailto → `info@holzpalettentara.de` (footer + form fallback, matches JSON-LD `contactPoint.email`) — 2026-10-17.
        That mailbox must exist and be monitored before launch (the domain isn't live yet). **[needs input]**
  - [x] address → `Weilertsweg 15, 64739 Höchst i. Odw.` in the footer and JSON-LD `PostalAddress`
        (`streetAddress`, `postalCode`, `addressLocality`) — 2026-10-17.
  - [ ] optional: phone number in the footer and JSON-LD `telephone`.
- [ ] **Replace the 5 partner cards' placeholder icons** (`assets/partner-*.svg`, added 2026-10-17 instead of `stub-logo.png`) with real partner logos/names, or keep them
  as industry icons. **[needs input]**
- [x] **About-section stats** `16+` years / `125+` projects: removed from the page on request (2026-10-17).
- [x] *(Obsolete: the domain runs on Cloudflare, GitHub Pages is unpublished.)* **Set up the custom domain.** No `CNAME` is written. Without it, GitHub Pages serves the site under
  `/holzpalettentara/` (assets and the language switcher are relative now, so the site works there), but all
  canonical/hreflang/og URLs (`holzpalettentara.de`) point to a domain that isn't live. **[needs input: DNS]**
  The deploy must write `CNAME` on every run (`gh-pages -d dist --cname holzpalettentara.de`, or a `CNAME` file
  emitted by the build). Otherwise each `npm run deploy` deletes the CNAME file GitHub adds, and the custom domain
  gets unset. Consider `--nojekyll` too.
- [x] **Make the language dropdown sub-path safe** — site-kit pipeline, 2026-10-17: option values are relative URLs resolved against the current page.
- [ ] **Optimize heavy media** — mostly done by the assets step (site-kit pipeline, 2026-10-17); originals stay in `assets/`.
  - [x] `video_proces_1.mp4` 40.4 MB → 5.9 MB (H.264 CRF 30, no audio, faststart). A shorter loop would cut more. **[needs input]**
  - [x] `hero-banner-blur.png` 3.7 MB → WebP 480/960/1600w (10–45 KB), `srcset` + `fetchpriority="high"` on mobile.
  - [x] Service images → WebP variants with `srcset`/`sizes`.
  - [ ] `hero-banner.jpeg` is now a 1200px JPEG (98 KB) for og:image; a real 1200×630 social card is still nicer.
  - [x] `palets.jpeg`, `stub-logo.png` excluded from the build (kept as sources).
- [ ] **Reduce git bloat.** Every binary is committed twice (`assets/` originals + `dist/assets/` optimised, now 6.7 MB instead of 47 MB). Decide whether
  `dist/` should be gitignored, since `gh-pages` deploys it anyway. Consider Git LFS for the video.
  **[needs input: decision]**

## Medium — SEO, accessibility, performance

- [x] **Fix `og:locale:alternate`** — site-kit pipeline, 2026-10-17: the generic SEO head emits one tag per other language.
- [ ] **Shorten meta titles/descriptions** to the CLAUDE.md limits (title 50–60, description 150–160):
  DE title 62 · EN description 162 · PL description 172 · FR title 75 · FR description 187.
- [ ] **Allow zooming.** Remove `user-scalable=no, maximum-scale=1.0, minimum-scale=1.0` from the viewport meta
  (WCAG 1.4.4; Lighthouse accessibility fails on it).
- [x] **Replace the Tailwind browser CDN** — site-kit pipeline, 2026-10-17: Tailwind compiled at build time + Lightning CSS (31 KB CSS instead of a ~270 KB runtime compiler). Font Awesome CDN → inline SVG icons, Google Fonts → self-hosted Work Sans, EmailJS CDN → bundled.
- [x] **Escape translation values** — site-kit pipeline, 2026-10-17: auto-escaping + `json` filter.
- [x] **Make the build fail on unknown variables** — site-kit pipeline, 2026-10-17: `throwOnUndefined`; the output check runs on every build.
- [ ] **Make the contact modal accessible:** add `role="dialog"`, `aria-modal="true"` and `aria-labelledby`,
  trap focus while open, and return focus to the trigger on close. Minor: the Esc handler also runs
  `closeContactModal()` when the modal is already closed.
- [ ] **Label the language `<select>`.** `#languageDropdown` has no accessible name; add an `aria-label`
  (translated).
- [ ] **Hide the decorative hero `<video>` from assistive tech** (`aria-hidden="true"`).
- [ ] **Fix the favicon set.** `apple-touch-icon` points to an SVG, which iOS doesn't support; add a 180×180
  PNG. Browsers also request `/favicon.ico`, which returns 404; add one.
- [ ] **Protect the contact form server-side.** The rate limit is client-side only (localStorage `_cf_sends`,
  3 per 24 h). Restrict allowed origins and set quotas in the EmailJS dashboard.

## Low — housekeeping

- [ ] **Remove or archive the legacy root `index.html` and `index-en.html`.** They predate the i18n build,
  have diverged from the templates in `src/`, aren't deployed, and CLAUDE.md still calls them the main files.
- [ ] **Update CLAUDE.md.** Outdated claims: "no build step", `index.html` as the main page, "animated digit
  counters" (they're static), "language switcher not wired" (it is), "Work Sans on German page only",
  DE/EN-only hreflang rules (there are 4 languages), preconnect/Google-Fonts rules (nothing external is loaded
  any more). Point it at `BUILD.md` (site-kit, `src/`, `content/`).
- [ ] **Untrack `.claude/settings.local.json`.** It's meant to be personal. Run `git rm --cached` and add it to
  `.gitignore`.
- [ ] **Fix the SEO reminder hook** in `.claude/settings.json`. It reads `$CLAUDE_TOOL_INPUT_FILE_PATH` from
  env vars, but Claude Code passes hook input as JSON on stdin, so it probably never fires. It should also
  match `src/**/*.njk` and `content/**/*.json` edits.
- [x] *(Obsolete: GitHub Pages is unpublished since 2026-12-07.)* **Clean the `gh-pages` branch.** It still publishes stale `.claude/` files and `.gitignore` from when it
  was created. `gh-pages` defaults to `dotfiles: false`, so it never removes them.
- [x] **Fix `package.json`** — site-kit pipeline, 2026-10-17: new description, no `main`, real scripts (build, dev, serve, check, typecheck).
- [x] **Stop hard-coding the copyright year** — site-kit pipeline, 2026-10-17: `{{ build.year }}`.
- [ ] **Review the global `* { z-index: 1 }` rule** in `src/styles/site.css`. It applies to every element and can
  cause stacking surprises.
- [ ] **`npm audit`: `braces@3.0.3` (high, deep brace-pattern DoS, no patched release)** via Nunjucks' optional
  watcher and gh-pages. Build-time only and never fed untrusted globs; recheck when a fix ships.
- [ ] **Be careful with the responsive CSS overrides** that select Tailwind class names (for example
  `#services .grid.grid-cols-2`, `#services .w-96`; the about section now uses its own `.about-*` classes). Renaming those classes in markup silently breaks
  the mobile layout. Consider dedicated class names instead.
