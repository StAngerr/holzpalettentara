---
name: i18n-sync
description: Add, change or remove any visible text on the site across the templates in src/ and all four locale files (content/locales/de, en, pl, fr) in one consistent pass, then validate and rebuild. Use for any copy edit, new section/field, alt text or meta change, or when adding a new language.
argument-hint: "[what to add or change]"
allowed-tools: Read Edit Write Bash Grep Glob
---

Make the requested content change: $ARGUMENTS

All visible text lives in `content/locales/{de,en,pl,fr}.json`; every top-level key there is a template
variable in the Nunjucks templates under `src/` (`{{ about.p1 }}`). Non-translated facts (company name,
address, email, EmailJS IDs) live in `content/site.json` → `{{ site.… }}`. The four locale files must always
have **identical key sets**. Pipeline details: `BUILD.md`.

## Steps

1. **Locate.** Grep `src/` (sections in `src/sections/`, header/footer/modal in `src/partials/`) for the
   element, and read the matching JSON subtree in `content/locales/de.json`.
   Never edit `dist/`, root `index.html` or `index-en.html` (generated / legacy).
2. **Keys.** Reuse the existing naming pattern of that section (`section.element`, `section.card1.title`,
   `li1…liN`). New keys go at the matching position in **all four** files. Top-level keys `site`, `siteUrl`,
   `page`, `languages` and `build` are reserved.
3. **Template.** Use `{{ key.path }}` (auto-escaped). Images: `{{ image('file.jpg', { alt: section.imgAlt,
   sizes: "…", class: "…", loading: "lazy" }) }}` — alt is required; width/height/srcset are generated. Other
   asset URLs: `{{ asset('file.svg') }}`. Icons: `{{ icon('check', 'classes') }}`. Data for JavaScript goes
   into the `site-data` JSON block in `src/layouts/base.njk` via the `json` filter, never into JS strings.
   Keep heading order (h1 → h2 → h3 → h4). New `<section>`s need an `id`, `aria-labelledby` pointing at
   their heading, and possibly nav links in header + footer.
4. **Write copy.**
   - German is the source language: formal "Sie", concise, business tone. Write DE first, then translate
     to EN, PL (informal "Ty", like the rest of the Polish page) and FR. Don't leave English placeholders.
   - Languages are straight translations — no per-language market or region targeting.
   - Work the business keywords from CLAUDE.md in naturally where relevant (headings, alt, meta).
   - Any character is allowed (output is escaped). Prefer typographic quotes („…“ DE, “…” EN, „…” PL,
     « … » FR); write a non-breaking space as ` ` in JSON.
   - `meta.title` 50–60 chars, `meta.description` 150–160 chars, in every language.
5. **Validate:** `npm run check` and fix every error. Pre-existing warnings listed in `TODO.md` may stay,
   but don't add new ones.
6. **Build:** `npm run build` — it fails on undefined template variables, broken links and invalid
   JSON-LD, and ends with `check 0 error(s)`.
7. If the change is visual, use `/preview` to eyeball DE plus at least one other language at desktop and
   mobile width. Long German/French strings are the usual source of overflow.
8. Report which keys were added or changed, and remind the user that `dist/` changed and belongs in the same
   commit as the source change.

## Adding a new language

Add `{ code, locale, path: "<code>/", label }` to `languages` in `site.config.mjs` and create
`content/locales/<code>.json` with the same keys as `de.json`. hreflang links, the language switcher,
`og:locale:alternate` and `sitemap.xml` are generated from the config. `npm run check` reports missing keys.
