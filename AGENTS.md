# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

> **Current build setup (2026-10-17):** the "Project Overview", "Architecture", "Styling" and "Development"
> sections below are outdated. The site is built by the `site-kit` pipeline (`packages/site-kit/`) from
> `src/` (Nunjucks templates, CSS, JS), `content/` (locale texts + `site.json`) and `assets/` into `dist/`:
> `npm run build`, `npm run dev`, `npm run check`. Everything is described in **`BUILD.md`**. Fonts, icons,
> Tailwind and EmailJS are self-hosted/bundled, so the preconnect/Google-Fonts rules below only apply to
> external domains that are actually used (currently none). The SEO rules otherwise still apply.

## Project Overview

Static landing page for "Holz, Paletten TARA" — a wood pallet trading company based in Western Germany. The site is bilingual (German primary, English secondary) with two standalone HTML files.

## Architecture

- **`index.html`** — Main German-language landing page (fully styled, production-ready layout)
- **`index-en.html`** — English-language version (earlier/simpler draft, not yet matching the German design)
- **`assets/`** — Static images (JPEG, PNG) and SVG graphics (logo, Europe map)
- No build step, no bundler, no JavaScript framework

## Styling

- Tailwind CSS v4 loaded via `@tailwindcss/browser@4` script tag
- Font Awesome 6.7.x via CDN for icons
- Google Fonts "Work Sans" (German page only)
- Custom CSS is inline in `<style>` blocks within each HTML file
- Design tokens: primary color `#0C2556`, services background `#EFF5F9`
- Decorative grid pattern (`.matrix`) used as background elements across sections

## Key Design Details

- Fixed header that changes from transparent to solid (`sticky-header` class) on scroll via vanilla JS
- Language switcher is a `<select>` dropdown (navigation not yet wired up — see TODO in script)
- Sections: hero, about (with animated digit counters), services, partners (stub logos), map (embedded SVG), footer

## Development

Open `index.html` directly in a browser or use any static file server. There is no build/test/lint pipeline.

## SEO Rules (MANDATORY)

**Every HTML change in this project MUST comply with these rules. Violations must be fixed before considering any task complete.**

### Business Keywords (use naturally in titles, headings, meta, alt text)
- **DE**: Holzpaletten, Europaletten, Paletten kaufen, Palettenhandel, Holzpaletten Deutschland, Paletten Großhandel, Einwegpaletten, Mehrwegpaletten, Paletten Lieferant, Paletten Westdeutschland
- **EN**: wood pallets, euro pallets, pallet trading, pallet supplier Germany, wholesale pallets Europe, one-way pallets, reusable pallets

### Required `<head>` Elements (every HTML page)
1. Unique, descriptive `<title>` (50-60 chars, must include primary keyword — never generic like "Parallax Site")
2. `<meta name="description">` (150-160 chars, compelling, includes keywords)
3. `<meta name="robots" content="index, follow">`
4. `<link rel="canonical" href="...">` pointing to the page's own canonical URL
5. `<link rel="alternate" hreflang="de">`, `hreflang="en"`, and `hreflang="x-default">` with real production URLs
6. Open Graph tags: `og:title`, `og:description`, `og:image`, `og:url`, `og:type`, `og:locale`
7. Twitter Card tags: `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`
8. `<link rel="icon">` favicon
9. `<meta name="theme-color" content="#0C2556">`
10. `<link rel="preconnect">` for all external CDN domains

### Structured Data (JSON-LD)
Every page must include a `<script type="application/ld+json">` block with:
- `Organization` schema (name, url, logo, address, contactPoint, areaServed)
- `WebPage` schema with name and description

### Heading Hierarchy
- Exactly ONE `<h1>` per page — must be the main content heading, keyword-rich
- No `<h1>` in header/footer/nav (use `<span>` or `<p>` for logo text)
- Headings follow strict order: h1 > h2 > h3, no skipping levels

### Images & Media
- Every `<img>` must have a descriptive, keyword-relevant `alt` (not generic "Warehouse")
- Below-the-fold images must use `loading="lazy"`
- Images should have `width` and `height` attributes
- `<object>` SVG embeds must have `aria-label` for accessibility

### Semantic HTML
- Use landmark elements: `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`
- Every `<section>` should have `aria-labelledby` referencing its heading
- Links must have meaningful anchor text

### Crawlability
- `robots.txt` must exist at project root
- `sitemap.xml` must exist listing all pages with hreflang annotations

### Performance
- `<link rel="preconnect">` for fonts.googleapis.com, cdn.jsdelivr.net, cdnjs.cloudflare.com
- Google Fonts must use `&display=swap`
- Non-critical JS should use `defer`

### SEO Audit Skill
Run `/seo-audit` to perform a full audit against all rules above and auto-fix violations. Run `/seo-audit report` to get a report without auto-fixing. The skill lives in `.Codex/skills/seo-audit/SKILL.md`.
