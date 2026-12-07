# What the site still needs

*holz-paletten-tara.de · checked on 6 Dec 2026 · based on the project notes, an audit of the built pages, checks of the live site and a Lighthouse test.*

Only things that bring real value are listed. What I'd skip is at the end, with reasons.

**About the legal parts:** I'm not a lawyer. The legal points come from research against the law texts and official guidance; where something is unsettled or only a common opinion, I say so. The final Impressum and privacy texts should come from a reputable generator or a lawyer.

---

## The short version

The site is fast and technically sound (Lighthouse on the live site: performance 92–100, SEO 100, best practices 100, accessibility 88). What's missing is mostly **not code**:

| Priority | What | Why |
|---|---|---|
| 1 | Impressum + privacy page | Required by law; the main real risk today |
| 2 | Working contact email + phone | The address shown on the site cannot receive mail |
| 3 | Two switches: force HTTPS, turn off the old GitHub copy | 5 minutes, removes an insecure and a duplicate version |
| 4 | Save the work in git | Everything since October exists only on one computer |
| 5 | Accessibility fixes | About half a day, helps real visitors |
| 6 | Search setup and local presence | Without it Google has little to go on |

A **cookie banner is not needed** (details in section 3).

---

## 1. Legal pages (must have)

### 1.1 Impressum

**What:** a page with the company's legal identity, linked in the footer of every page and every language.

**Why:** required by § 5 DDG (the law that replaced the TMG in 2024). Fines can reach €50,000; the realistic risk is a warning letter (Abmahnung) from a competitor or association, with lawyer's fees. The site is public now, so this is the most urgent item.

**What goes in** (for a sole proprietor; a GmbH needs more):

```
Impressum
Angaben gemäß § 5 DDG

[Vorname Nachname]
Holz, Paletten & TARA
Weilertsweg 15
64739 Höchst i. Odw.

Telefon: [Nummer]
E-Mail: [funktionierende Adresse]
Umsatzsteuer-ID: [DE…]   (or the Wirtschafts-ID, if assigned)
Handelsregister: [Gericht, Nummer]   (only if registered)
```

- The law asks for an email **plus a second fast way to reach you**. A phone number is not named in the law, but it is the usual and safest choice.
- The email must really work. A court (LG München I, 2025, as reported in summaries) treated an address that only sent automatic replies as a violation.
- **Don't add** the old link to the EU online dispute platform. It was shut down on 20 July 2025; many templates still contain it.
- The consumer-arbitration sentence (§ 36 VSBG) is only required above 10 employees.

**Needed from the client:** owner's full name, legal form, VAT ID, register entry (if any), phone, email.

### 1.2 Privacy page (Datenschutzerklärung)

**What:** a page explaining which personal data the site handles, linked in the footer next to the Impressum.

**Why:** GDPR Art. 13. Even without cookies, the site handles personal data in two places: every visit (the host sees the visitor's IP address) and the contact form.

**What this site's text must cover:**

| Section | Content for this site |
|---|---|
| Who is responsible | Name, address, email of the owner |
| Hosting | Cloudflare (USA) delivers the pages and sees IP address, time, page, browser |
| Contact form | Which fields, that they go through EmailJS (servers in the USA) to the company inbox, purpose: answering the enquiry |
| Stored in the browser | One counter (`_cf_sends`) that limits the form to 3 messages per day. No cookies |
| Transfers outside the EU | Cloudflare and EmailJS: on which basis (see 1.4) |
| How long data is kept | e.g. until the enquiry is settled, business letters longer |
| Visitor's rights | Access, correction, deletion, objection |
| Complaints | Hessian data protection authority (HBDI), Wiesbaden |

**Not needed**, because the site doesn't have them: sections on analytics, cookies, Google Fonts, maps, YouTube, social plugins. The fonts and icons are served from the site itself, so the well-known "Google Fonts" warning letters cannot hit this site.

**Language:** German is the binding version. No law fixes the language; some authorities recommend translating the privacy text when a site addresses other countries (I could not confirm this in a primary source). Sensible minimum: German page linked from all four languages. Better: add an English version.

**Where the text comes from:** a generator (for example eRecht24, or Datenschutz-Generator.de by Dr. Schwenke) or a lawyer. Check each generator's terms; some free versions require a visible credit link. Whatever you use must name the real setup above.

### 1.3 Short notice at the contact form

**What:** one sentence with a link, directly above the send button.

**Example:**
> Ihre Angaben verwenden wir zur Bearbeitung Ihrer Anfrage. Details in der [Datenschutzerklärung].

**Why:** people must be informed at the moment they give their data. A **consent checkbox is not needed** for a plain enquiry form; that is the common view of German IT-law firms (answering an enquiry rests on the law, not on consent). I did not verify it in a primary source, so let the generator or lawyer confirm.

Also: mark phone and website as optional (they are), and keep only name/company, email and message mandatory.

### 1.4 Tidy up where form messages travel

Today: **browser → EmailJS (USA) → a private Gmail inbox.** That is two outside companies. A private Gmail account normally comes without a data-processing contract for business use (a common view; I did not verify Google's terms).

| Step | What to do | Effort |
|---|---|---|
| Now | In EmailJS, change the recipient from Gmail to the company's IONOS mailbox | 2 minutes |
| Now | Accept EmailJS's data-processing agreement (linked in its privacy policy) | 10 minutes |
| Now | Name Cloudflare in the privacy text. Cloudflare publishes a data-processing addendum with its terms; check once that it covers the free plan (I could not confirm that) | 10 minutes |
| Later, optional | Replace EmailJS with a small function on Cloudflare that sends to the IONOS mailbox: one company less | half a day |

Background: Cloudflare states it is certified under the EU–US Data Privacy Framework. An EU court upheld that framework in September 2025; an appeal is pending, and I found no decision as of December 2026. EmailJS relies on standard contract clauses instead.

---

## 2. Contact basics (broken today)

### 2.1 The email address on the site doesn't exist

The footer, the form's fallback message and the search-engine data all show `info@holzpalettentara.de`. That domain was never registered, so **every mail to it bounces**. It also conflicts with the Impressum rule above.

**Fix:** tell me the client's real address (one of the two IONOS mailboxes). It's a one-line change.

### 2.2 No phone number anywhere

Business buyers call. A phone number also covers the Impressum's "fast contact" requirement and is needed for a Google Business Profile.

### 2.3 Test the form once, for real

A "sent successfully" message doesn't prove the mail arrived. Send one test with the client and confirm it lands in the right inbox. I can't do this without your OK, because it sends a real email.

Also make sure EmailJS's warning emails (at 80/95/100 % of the monthly quota) go to an inbox someone reads.

---

## 3. Cookie banner: not needed

**Why not:**
- The site sets **no cookies**. Checked on the live site with repeated requests: no cookie is sent, also not by Cloudflare.
- There is no analytics, no advertising, no embedded map or video from other companies.
- The only thing stored in the browser is the form's send counter. The law (§ 25 TDDDG) exempts storage that is strictly necessary for a function the visitor uses. Whether a spam limit counts is not decided by any court I could find, but it is a defensible reading. Mention the counter in the privacy text.

**You would need a banner if you add:** Google Analytics or similar, a Google Maps or YouTube embed, reCAPTCHA, Meta pixel, fonts loaded from Google.

**One thing to leave off:** Cloudflare's "Bot Fight Mode". It sets a cookie (Cloudflare classes it as strictly necessary, so still no banner, but it would have to be mentioned).

If you want visitor statistics later, use Cloudflare Web Analytics: it works without cookies.

---

## 4. Two switches and one backup (do today)

| What | Where | Why |
|---|---|---|
| **Always Use HTTPS** → On | Cloudflare → domain → SSL/TLS → Edge Certificates | `http://holz-paletten-tara.de` still shows the site unencrypted (checked today) |
| **Turn off the old GitHub Pages site** | GitHub → repository → Settings → Pages | The old copy is still online and tells Google its real address is a domain that doesn't exist |
| **Commit and push the project** | I can do it when you say so | 81 changed files since October are only on this computer |

---

## 5. Accessibility

### 5.1 Does the accessibility law (BFSG) apply?

**Probably not**, for two reasons:
1. The law covers online services **for consumers** that lead to a consumer contract. Official guidance says pure presentation sites are usually not affected. An enquiry form is not explicitly addressed, so this is not fully settled.
2. Businesses with **fewer than 10 employees and at most €2 million turnover** (or balance sheet total) are exempt for services (§ 3 Abs. 3 BFSG).

**To be safe, ask the client:** fewer than 10 employees? turnover under €2 million? do you actually sell to private persons? If private buyers are not wanted, I'd remove the "Privatperson" option from the form: it weakens the "business customers only" argument and makes the form longer.

The fixes below are worth doing anyway. They're cheap and help real people; they are not a ranking factor (Google names no accessibility signal).

### 5.2 What to fix

| Problem | What a visitor experiences | Fix |
|---|---|---|
| Zoom is blocked | People with weak eyesight can't pinch-zoom on a phone | Remove one setting |
| Language switcher has no name | A screen reader says only "combo box, DE" | Add a label "Sprache" |
| Language switcher shows no focus | Keyboard users can't see where they are | Visible focus ring |
| Contact window isn't announced as a dialog | Screen-reader and keyboard users stay "behind" the window and get lost | Dialog role, move focus in, keep it inside, return it on close |
| Form fields lose their focus outline | Only a thin border changes colour | Clear focus ring |
| No "skip to content" link | Keyboard users tab through the whole menu on every page | One hidden link |
| Video plays in a loop with no stop | Distracting or even nauseating for some people; fails a basic rule (WCAG 2.2.2) | Pause button + no autoplay for people who turned off animations |
| Wrong image description | The handshake photo is described as a "pallet warehouse" | Correct the text in 4 languages |
| Two colours too pale | Green success text and the red "*" are below the readable minimum (3.3:1 and 3.8:1, needed 4.5:1) | Darker shades |
| Form doesn't offer autofill | People retype name, email, phone | Add autofill hints |

**Effort:** about half a day for all. Expected result: Lighthouse accessibility from 88 to about 100. What already passes: one main heading, clean heading order, labels on every form field, and the other 13 colour pairs tested. Not tested: white text on top of the moving video.

---

## 6. Being found in search

The technical side is done (SEO score 100, sitemap, language links). What moves rankings now:

### 6.1 Register the site with Google and Bing

**What:** add `holz-paletten-tara.de` in Google Search Console and Bing Webmaster Tools, submit the sitemap.

**Why:** it is the only way to see whether Google has indexed the pages, for which searches the site appears, and whether there are problems. Verification is one DNS record, which you add in Cloudflare. Free, 15 minutes.

### 6.2 Say where the company is

Titles and descriptions say "Westdeutschland". The company is in Höchst im Odenwald. Buyers search with places.

| | Example |
|---|---|
| Today | Holzpaletten kaufen – Palettenhandel in Westdeutschland \| TARA |
| Better | Holzpaletten & Europaletten kaufen – Palettenhandel Odenwald \| TARA |

Also fix while at it: the French title is too long (75 characters, cut off in Google), three descriptions are too long, and the Polish description has a wording error ("w zachodnioniemieckich Niemczech"). All languages stay plain translations of the German text.

**Needed from the client:** which region words fit (Odenwald, Südhessen, Rhein-Main, Darmstadt?).

### 6.3 Put real words on the first screen

The first screen has a slogan and a button. Google and visitors learn nothing concrete.

**Example subline:**
> An- und Verkauf von Europaletten, Einweg- und Mehrwegpaletten. Lieferung ab Höchst im Odenwald in ganz Deutschland und Europa.

### 6.4 Local presence (the biggest lever)

- **Google Business Profile** for the address: appears in the map results for searches like "Paletten kaufen" nearby. Needs the phone number and a decision whether customers may visit.
- **Directory entries** with identical name, address and phone: wlw.de (the main German B2B supplier search), Gelbe Seiten, Das Örtliche, the IHK directory.
- Ask two or three customers for a Google review.

This is work for the client or you, not code.

### 6.5 Concrete product information

Each page has about 750 words covering everything at once, and no product facts: no pallet types, sizes, quality grades, minimum quantities.

| Step | What |
|---|---|
| First | A product block on the home page: types, sizes, grades, minimum order, delivery area |
| Later | Own pages for the main searches: Europaletten, Paletten-Ankauf (the company also buys), suppliers |

The build already creates new pages in all four languages. **Needed from the client:** the actual facts. I won't invent them.

### 6.6 Small fixes

- **Menu order:** "Über uns" is first in the menu but the last section on the page since you moved it. Move the menu entry to the end.
- **"Standorte"** in the menu suggests branch offices; the section shows the delivery area. Rename, e.g. "Liefergebiet".
- **www:** `www.holz-paletten-tara.de` shows a second copy instead of forwarding to the main address. Harmless (the pages name the main address as the original), but a forwarding rule is cleaner.
- **Company data for Google:** once phone and opening hours are known, add them to the hidden company data.

---

## 7. Speed and technical polish

| Problem (measured) | Effect | Fix |
|---|---|---|
| Phones download the hero video although it's hidden | 0.5–2 MB of mobile data wasted per visit; the rest of the page is under 0.5 MB | Load the video only on wide screens |
| Browsers re-check every file on every visit | Repeat visits are slower than necessary; files have fingerprinted names and could be kept for a year | One settings file for Cloudflare (`_headers`) |
| The video can't be requested in parts | The server always sends the whole 5.9 MB. Safari may refuse to play it | **Test first:** open the site in Safari on a Mac or iPad. If the video doesn't play, host it differently |
| No error page | A wrong address shows a blank white page | Small 404 page with a link home |
| No `favicon.ico`, iPhone icon is an SVG | Browser tab icon missing in some browsers; no icon when saved to an iPhone home screen | Two small image files |
| No security headers | Missing standard protections (e.g. forcing HTTPS on return visits) | Same `_headers` file |

**Effort:** 2–3 hours for everything except a possible video move.

---

## 8. Contact form quality

| What | Why | Effort |
|---|---|---|
| Hidden "honeypot" field | The form's keys are public; simple spam bots fill every field and get rejected. Invisible to people | 30 minutes |
| Fix the EmailJS template | Subject arrives as "Contact Us:" with nothing after it; sender name is empty for companies | 5 minutes in EmailJS |
| Start on "Unternehmen" instead of "Privatperson" | Matches the real customers | 5 minutes |
| Ask what a quote needs | Pallet type, rough quantity, delivery postcode → fewer back-and-forth emails. Example: "Europalette, ca. 200 Stück, PLZ 64739" | 2 hours, after the client confirms the fields |

---

## 9. Content the client should check

- **"Unsere Partner"** shows five industry icons labelled like partners. Either rename the section ("Branchen, die wir beliefern") or add real references the client may name.
- **Owner's name** under the portrait. It's needed for the Impressum anyway and builds trust.
- **Technical claims** in the supplier section (load figures, EPAL licence, wood regulations): the client should confirm each one is correct for their business.
- **Translations:** have a native speaker read the English, Polish and French pages once.

---

## 10. Who owns what

| Thing | Where | Owner today |
|---|---|---|
| Domain + email | IONOS | Client ✓ |
| Website hosting + DNS | Cloudflare | **Your** personal account |
| Contact form service | EmailJS | to clarify |
| Inbox for enquiries | Gmail | to clarify |
| Source code | This computer / GitHub | You |

**Why it matters:** if you're unavailable, the client can't change DNS or the website. Either add the client as a member of the Cloudflare account, or move the site to an account the client owns. Write down the logins' owners and the renewal dates.

Also still pointing at the old setup: `npm run deploy` publishes to GitHub Pages, not Cloudflare. I can switch it.

---

## What I would not do

| Idea | Why not |
|---|---|
| Cookie banner | Nothing on the site needs consent; a banner would only annoy visitors |
| Accessibility "overlay" widget | Doesn't fix the real problems; the fixes in section 5 do |
| Blog, or a page per town | Thin pages nobody maintains don't rank and look abandoned |
| Live chat, pop-ups, newsletter sign-up | No one to staff them; they need consent and a longer privacy text |
| Google Analytics | Needs a banner. Search Console answers the important questions for free; Cloudflare Web Analytics covers the rest without cookies |
| Paid SSL certificate | The free one from Cloudflare is equally secure |
| Tightening the email policy (DMARC) now | Fine as it is; revisit only if someone forges the company's address |

---

## Suggested order

**Batch 1 — I can do now, no client needed (about 1 day):**
accessibility fixes (5.2) · video on phones, caching, 404, icons (7) · menu order and labels (6.6) · honeypot (8) · title lengths and the Polish error (6.2) · commit and push · switch the deploy command to Cloudflare.
You: the two switches in section 4, and a Safari video test.

**Batch 2 — needs the client's facts (2–3 hours after I have them):**
Impressum · privacy page · form notice · real email and phone · EmailJS recipient and agreement · form test · Search Console and Bing.

**Batch 3 — search and content (ongoing):**
location in titles · first-screen text · Google Business Profile and directories · product block, later product pages · references.

---

## What I need from the client

- [ ] Owner's full name and the legal form (sole proprietor, e.K., GmbH…)
- [ ] VAT ID (or Wirtschafts-ID); commercial register entry if there is one
- [ ] Phone number and opening hours
- [ ] Which email address to show on the site
- [ ] Who reads the form enquiries, and in which inbox
- [ ] Who owns the EmailJS account
- [ ] Fewer than 10 employees and under €2 million turnover? (yes/no)
- [ ] Do you sell to private persons? (yes/no)
- [ ] Pallet types, sizes, quality grades, minimum order, delivery area
- [ ] May customers visit the address? (for the Google profile)
- [ ] Which region words fit (Odenwald, Südhessen, Rhein-Main…)
- [ ] References you may name, if any
- [ ] Confirmation of the technical claims in the supplier section

---

## Sources

Law and official guidance
- [§ 25 TDDDG (storage on the device, consent)](https://www.gesetze-im-internet.de/ttdsg/__25.html)
- [BFSG § 1 scope](https://www.gesetze-im-internet.de/bfsg/__1.html) · [§ 2 definitions](https://www.gesetze-im-internet.de/bfsg/__2.html) · [§ 3 exemption for very small businesses](https://www.gesetze-im-internet.de/bfsg/__3.html)
- [Bundesfachstelle Barrierefreiheit: FAQ on the BFSG](https://www.bundesfachstelle-barrierefreiheit.de/DE/Barrierefreiheitsstaerkungsgesetz/FAQ/faq_node)
- [§ 36 VSBG (consumer arbitration notice)](https://www.gesetze-im-internet.de/vsbg/__36.html)
- [IHK Karlsruhe: Impressum duties](https://www.ihk.de/karlsruhe/fachthemen/recht/internetrecht/impressumspflichten-6266634)
- [IHK Stuttgart: EU dispute platform closed](https://www.ihk.de/stuttgart/fuer-unternehmen/recht-und-steuern/it-recht/os-plattform-zur-streitbeilegung-wird-eingestellt-6488402)
- [Hessian data protection authority (address)](https://www.bfdi.bund.de/SharedDocs/Adressen/EN/LfD/Hessen.html)
- [W3C: Pause, Stop, Hide (WCAG 2.2.2)](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

Providers
- [Cloudflare: which cookies it sets and when](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/)
- [Cloudflare: data processing addendum](https://www.cloudflare.com/cloudflare-customer-dpa/)
- [EmailJS: privacy policy (servers, agreement)](https://www.emailjs.com/legal/privacy-policy/)

Background
- [e-recht24: phone number in the Impressum](https://www.e-recht24.de/impressum/1023-impressum-telefonnummer.html)
- [e-recht24: contact forms and data protection](https://www.e-recht24.de/dsg/12687-kontaktformular.html)
- [Google: page experience and ranking](https://developers.google.com/search/docs/appearance/page-experience)
