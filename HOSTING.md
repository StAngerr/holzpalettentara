# Hosting options for holzpalettentara.de

*Prepared 19 Oct 2026. Prices and free-plan limits change often: check the provider's own page before you buy. Prices marked ≈ come from comparison sites, not the provider.*

---

## The short answer

**My recommendation:**
**Cloudflare Pages** (hosting, free)
\+ **.de domain at INWX** (≈ €5/year)
\+ **mailbox.org** for `info@holzpalettentara.de` (€3/month)

≈ **€40 per year**, fastest option, commercial use allowed, fits our build exactly.

**If you want one German provider and one invoice instead:**
**all-inkl.com** (domain + email + hosting in one package, ≈ €5–8/month, German support, servers in Germany).

**Don't use for the real business site:** GitHub Pages (terms exclude business sites) and Vercel free (non-commercial only).

---

## What the site actually needs

Our site is **static**: the build produces a finished `dist/` folder (HTML, CSS, JS, images, video). There's no database, no PHP, no WordPress. So almost any host works. What matters:

- **Custom domain + HTTPS** (free certificate)
- **Commercial use allowed** in the terms
- **Email** for `info@holzpalettentara.de`: the site shows this address, so the mailbox must exist
- **Fast in Germany and Europe** (customers in DE, FR, BE, LU, CH, PL…)
- **GDPR (DSGVO):** a contract for data processing (AVV/DPA) with the host, and the host named in the privacy policy (it sees visitors' IP addresses)
- **Nice to have:** long caching for our hashed files, easy re-deploys, preview links

**Traffic is small.** One visit ≈ 0.5 MB on a phone (after the planned video fix) to ≈ 3.5 MB on desktop with the hero video. Even 2,000 visits per month is only ≈ 5–7 GB. Every option below handles that.

---

## Option 1 — Cloudflare Pages ⭐ recommended

**Cost:** €0 for hosting
**Company:** Cloudflare (USA), servers worldwide incl. Frankfurt, Düsseldorf, Berlin, Hamburg

**Pros**
- Free plan with **no published bandwidth limit** for static files
- **Global CDN:** fast for every customer country, HTTP/3, brotli compression
- Automatic HTTPS, DDoS protection, free cookie-less **Web Analytics**
- Preview link for every upload (show changes before they go live)
- Custom cache headers via a `_headers` file: our hashed files can be cached for a year
- Limits fit easily: 20,000 files, 25 MB per file (our video is 5.9 MB)

**Cons**
- US company: name it in the privacy policy, accept Cloudflare's DPA (part of its terms) and rely on the EU-US Data Privacy Framework. Most German sites do this, but a German host is legally simpler.
- **Cloudflare can't register .de domains.** Buy the domain elsewhere (INWX) and move its DNS (nameservers) to Cloudflare. That's needed for the bare domain without `www`.
- No email hosting (only *Email Routing*: forwards `info@` to e.g. Gmail; it can't send)
- English dashboard, more settings than a classic host

**How we'd deploy**
- Build: `npm run build`
- Upload: `npx wrangler pages deploy dist` (one command), or connect the GitHub repo
- I'd add a `_headers` file to the build (1-year cache for hashed files) and a `404.html`
- `npm run preview` (our prod-server, preset `cdn`) already simulates this setup

---

## Option 2 — all-inkl.com (all in one, German)

**Cost:** ≈ €4.95/month (*Privat*) to ≈ €7.95/month (*Privat+*); ≈ €9.95 for *Premium*
**Company:** ALL-INKL.COM, Friedersdorf (Saxony), servers in Germany

**Pros**
- **Domain(s), email mailboxes and hosting in one contract:** `info@` works immediately
- German company and support, German contract and AVV: simplest for GDPR
- Free SSL (Let's Encrypt), no minimum term (per comparison sites)
- Very common among German small businesses; good reputation

**Cons**
- One data centre in Germany, **no CDN**: still fast in DE, a bit slower in FR/PL (fine for this site)
- Upload by SFTP/FTP instead of one deploy command (can be scripted: `lftp` or WinSCP sync)
- Cache headers via an `.htaccess` file (I'd generate it in the build)
- Costs money from day one; no preview links

**Good fit if:** the owner wants one German provider, one invoice and German phone support, and email solved in the same place.

---

## Option 3 — Netlify

**Cost:** free plan with 300 credits/month; paid from ≈ $9/month
**Company:** Netlify (USA), global CDN

**Pros**
- Very easy deploys (`npx netlify deploy --prod --dir dist`), preview links, `_headers` support
- **Netlify Forms:** could replace EmailJS for the contact form (no third-party email service)

**Cons**
- Since 2025 the free plan is **credit-based**, and when credits run out **the whole site is paused** until next month. That's risky for a business site, so plan on a paid tier.
- Bandwidth on the free plan only ≈ 15–30 GB/month (sources disagree)
- US company: same GDPR notes as Cloudflare
- No email, no .de registration

---

## Option 4 — Bunny.net (EU CDN, pay as you go)

**Cost:** ≈ $1/month minimum; delivery ≈ $0.01 per GB in Europe
**Company:** BunnyWay (Slovenia, EU), servers incl. Frankfurt

**Pros**
- **EU company:** easier GDPR story than US providers, with global CDN speed
- Very cheap at our traffic: practically the $1 minimum
- Fine-grained cache and header rules

**Cons**
- More manual: create a storage zone + pull zone, upload by FTP/API, no git integration out of the box
- Domain and email must come from elsewhere
- More technical settings than options 1–2

**Good fit if:** you want CDN speed *and* an EU provider, and don't mind a bit of setup.

---

## Other German web hosts (short)

- **Hetzner Webhosting:** from ≈ €1.90/month (comparison site, unverified); solid German data centres; check what email and domains are included.
- **IONOS / Strato:** cheap first-year offers, noticeably higher later, many upsells. OK, but read the renewal price.
- **netcup, Uberspace, manitu:** good, more technical/self-service.

All work the same way as all-inkl (SFTP upload + `.htaccess`).

---

## Not recommended for the business site

**GitHub Pages** (current test setup)
- GitHub's terms: Pages is *not* meant as free hosting for an online business or commercial sites. A sales and inquiry site is at least a grey area.
- Fixed caching (`max-age=600`), no custom headers, no email
- **Fine to keep as a free staging/preview copy**

**Vercel (free "Hobby" plan)**
- Non-commercial use only; a business site needs the Pro plan ($20/month per member), which is too much for a static page.

**Website builders / WordPress hosting**
- We already have a finished, faster static site; a builder would mean starting over.

---

## Domain (.de)

The domain doesn't exist yet: register it first.

- **INWX** (German registrar, good DNS, ≈ €5/year; check the renewal price)
- **all-inkl.com:** included in the hosting package
- **IONOS, Strato, united-domains:** fine, compare renewal prices
- Not possible at Cloudflare Registrar (.de not supported)

Tips:
- Register in the **company's name**, with the owner's login (not a developer's private account)
- Turn on 2-factor login at the registrar
- Set `www.holzpalettentara.de` to redirect to `holzpalettentara.de` (our canonical URLs use the version without `www`)

---

## Email for info@holzpalettentara.de

The site tells customers to write to this address, so it must be a real, monitored inbox.

- **Included with all-inkl / IONOS / Strato hosting:** easiest if you choose a German host
- **mailbox.org:** €3/month, German, privacy-focused, works with any domain and any mail app ⭐ (with Cloudflare/Netlify/Bunny)
- **Google Workspace / Microsoft 365:** ≈ €6–8/user/month, if the company already uses Gmail or Outlook
- **Zoho Mail free:** up to 5 users, but since 2026 **webmail/app only**: no Outlook/Apple Mail
- **Cloudflare Email Routing:** free forwarding to an existing inbox; can't send as `info@`

Set up **SPF, DKIM and DMARC** DNS records (the mail provider shows them), or replies may land in spam.

---

## Cost comparison (per year, approx.)

| Setup | ≈ per year |
|---|---|
| Cloudflare + INWX + mailbox.org | **€40** |
| all-inkl Privat (all in one) | **€60** |
| all-inkl Privat+ | **€95** |
| Bunny + INWX + mailbox.org | **€50** |
| Netlify Personal + INWX + mailbox.org | **€145** |

---

## GDPR checklist (any host)

- Sign/accept the host's **AVV / DPA** (data processing agreement)
- Name the host (and the email provider, EmailJS) in the **privacy policy**
- US providers: check they're certified under the **EU-US Data Privacy Framework**
- No tracking cookies → no cookie banner needed (Cloudflare Web Analytics is cookie-less)
- Impressum and privacy policy must be online **before** launch

---

## Step by step (recommended setup)

1. Register `holzpalettentara.de` at INWX (in the company's name, 2FA on)
2. Create a free Cloudflare account; add the domain; switch INWX nameservers to Cloudflare
3. Create a Pages project; upload: `npm run build` → `npx wrangler pages deploy dist`
4. Add custom domains `holzpalettentara.de` and `www` (redirect to the main one)
5. Book mailbox.org Standard; add the domain; add MX, SPF, DKIM, DMARC records in Cloudflare DNS
6. Send a test mail to and from `info@`; test the contact form
7. Google Search Console + Bing Webmaster Tools: verify the domain, submit `sitemap.xml`
8. Keep GitHub Pages only as a test copy (or switch it off)

**Alternative with all-inkl:** book *Privat* or *Privat+* (incl. domain) → create mailbox `info@` → upload `dist/` via SFTP → add `.htaccess` (I'll generate it) → steps 6–7.

---

## What I'd add to the build for the chosen host

- **Cloudflare / Netlify:** `_headers` file (hashed files cached 1 year, HTML revalidated), `404.html`
- **all-inkl / Apache hosts:** `.htaccess` with the same caching + compression rules, `404.html`
- **All:** a `CNAME`/domain setting where needed, a deploy command in `package.json`, and a matching `prod-server` preset so `npm run preview` behaves like the real host

---

## Sources (checked Oct 2026)

- [Cloudflare Pages limits (official)](https://developers.cloudflare.com/pages/platform/limits)
- [Cloudflare Pages + Workers free plan overview](https://costbench.com/software/cloud-infrastructure/cloudflare-pages-workers/free-plan/)
- [Cloudflare Registrar TLD support](https://developers.cloudflare.com/registrar/top-level-domains/)
- [Netlify free plan limits 2026](https://netli.fyi/blog/netlify-free-plan-limits-2026)
- [Netlify pricing and limits 2026](https://netli.fyi/blog/netlify-pricing-and-limits)
- [Vercel fair use guidelines (official)](https://vercel.com/docs/limits/fair-use-policy)
- [GitHub Pages limits (official)](https://docs.github.com/pages/getting-started-with-github-pages/github-pages-limits)
- [Bunny Storage pricing (official)](https://docs.bunny.net/storage/pricing)
- [CDN pricing comparison](https://egresscost.com/cdn-pricing)
- [all-inkl.com prices (trusted.de)](https://trusted.de/all-inkl-webhosting-kosten)
- [Hetzner prices (trusted.de)](https://trusted.de/hetzner-kosten)
- [INWX .de domain (official)](https://www.inwx.de/en/de-domain)
- [mailbox.org price change 2026 (Deskmodder)](https://www.deskmodder.de/blog/2026/07/15/mailbox-org-erhoeht-preise-und-verdoppelt-den-speicher-im-standard-tarif/)
- [Zoho Mail free plan details](https://emd.codeberg.page/zoho-mail-forever-free-plan.html)
