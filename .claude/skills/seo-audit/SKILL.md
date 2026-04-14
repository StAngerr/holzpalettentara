---
name: seo-audit
description: Full SEO audit for static HTML landing pages — checks meta tags, Open Graph, JSON-LD structured data, heading hierarchy, semantic HTML, image optimization, hreflang, crawlability, and Core Web Vitals. Auto-fixes all violations.
allowed-tools: Read Edit Write Bash Grep Glob
argument-hint: "[fix|report]"
---

Perform a strict SEO audit on all HTML files in this project. Check every rule below and report violations. Then fix all issues found automatically (unless `$ARGUMENTS` is "report", in which case only report without fixing).

Read each HTML file fully before auditing.

## Audit Checklist

### 1. Title & Meta Tags
- [ ] Every HTML file has a unique, descriptive `<title>` (50-60 chars, includes primary keyword)
- [ ] Every HTML file has `<meta name="description" content="...">` (150-160 chars, compelling, includes keywords)
- [ ] `<meta name="robots" content="index, follow">` is present
- [ ] `<meta name="keywords" content="...">` with relevant German and English keywords
- [ ] `<meta name="author" content="Holz, Paletten TARA">` is present
- [ ] No placeholder or generic titles like "Parallax Site"

### 2. Open Graph & Social Meta
- [ ] `og:title`, `og:description`, `og:image`, `og:url`, `og:type`, `og:locale` are set
- [ ] `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image` are set
- [ ] `og:locale:alternate` is set for the other language variant

### 3. Structured Data (JSON-LD)
- [ ] `Organization` schema with name, url, logo, address, contactPoint
- [ ] `LocalBusiness` or `Organization` with `areaServed` listing Germany, Poland, Ukraine, Belarus
- [ ] `WebPage` schema on each page
- [ ] `BreadcrumbList` if applicable
- [ ] Validate JSON-LD is well-formed JSON inside `<script type="application/ld+json">`

### 4. Heading Hierarchy
- [ ] Exactly one `<h1>` per page (the main page title, keyword-rich)
- [ ] Headings follow logical order: h1 > h2 > h3 (no skipping levels)
- [ ] Headings contain relevant keywords naturally
- [ ] No `<h1>` used for logos or decorative text in header/footer

### 5. Semantic HTML & Accessibility
- [ ] Use `<main>`, `<nav>`, `<article>`, `<section>`, `<aside>`, `<footer>`, `<header>` properly
- [ ] Every `<section>` has an `aria-labelledby` or `aria-label`
- [ ] All `<img>` tags have descriptive, keyword-relevant `alt` attributes (not just "Warehouse")
- [ ] All `<a>` links have meaningful text (no bare "click here")
- [ ] `<object>` tags for SVGs should have fallback text / `aria-label`
- [ ] Language attribute `lang=` is correct on `<html>` tag

### 6. Images & Media
- [ ] All images have `alt` attributes with descriptive, keyword-relevant text
- [ ] Images use `loading="lazy"` for below-the-fold content
- [ ] Images have `width` and `height` attributes to prevent layout shift (CLS)
- [ ] Consider `<picture>` with `srcset` for responsive images

### 7. Links & Navigation
- [ ] `<link rel="canonical" href="...">` on every page pointing to the preferred URL
- [ ] `<link rel="alternate" hreflang="de" href="...">` and `hreflang="en"` with real URLs (not example.com)
- [ ] `<link rel="alternate" hreflang="x-default" href="...">` for language fallback
- [ ] Internal links use descriptive anchor text
- [ ] External links use `rel="noopener noreferrer"` when opening in new tabs
- [ ] No broken internal links (check all `href="#..."` targets exist as `id=` attributes)

### 8. Performance & Core Web Vitals
- [ ] Critical CSS is inlined, non-critical CSS is deferred
- [ ] `<link rel="preconnect">` for external domains (fonts.googleapis.com, cdn.jsdelivr.net, cdnjs.cloudflare.com)
- [ ] Font display: `font-display: swap` is used (via `&display=swap` in Google Fonts URL)
- [ ] No render-blocking resources in `<head>` where avoidable
- [ ] `<meta name="theme-color" content="#0C2556">` is set

### 9. Crawlability & Indexing Files
- [ ] `robots.txt` exists at project root with appropriate rules
- [ ] `sitemap.xml` exists listing all pages with `<lastmod>`, `<changefreq>`, `<priority>`
- [ ] Sitemap includes hreflang annotations per URL

### 10. Favicon & PWA Basics
- [ ] `<link rel="icon" href="..." type="image/svg+xml">` or PNG favicons at multiple sizes
- [ ] `<link rel="apple-touch-icon" href="...">` for iOS

## Business Keywords (use naturally in titles, headings, meta, alt text)
- **DE**: Holzpaletten, Europaletten, Paletten kaufen, Palettenhandel, Holzpaletten Deutschland, Paletten Großhandel, Einwegpaletten, Mehrwegpaletten, Paletten Lieferant, Paletten Westdeutschland
- **EN**: wood pallets, euro pallets, pallet trading, pallet supplier Germany, wholesale pallets Europe, one-way pallets, reusable pallets

## Output Format

For each violation found, report:
- **File**: which HTML file
- **Rule**: which rule was violated
- **Current state**: what's there now (or "missing")
- **Fix**: what you will change

Then apply all fixes to the files.
