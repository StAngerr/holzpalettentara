# Domain & DNS setup — explained

*holz-paletten-tara.de · state of 25 Nov 2026 · written so you can follow every step we took and why.*

---

## 1. The big picture

### Who does what

| Who | Role for this site |
|---|---|
| **DENIC** | The registry for all `.de` domains. Keeps the official list "which domain belongs to whom, and **which name servers** answer for it". |
| **IONOS** | The client's provider. **Registrar** (the domain is bought and paid there), **email provider** (the mailboxes live there), and *until the switch* also the **DNS provider**. |
| **Cloudflare** | **Hosts the website** (our built `dist/` folder runs as the Worker `holzpalettentara`) and, after the switch, becomes the **DNS provider**. |
| **Our build** | `npm run build` → `dist/` → `npx wrangler deploy` uploads it to Cloudflare. |

The domain stays at IONOS. The email stays at IONOS. Only the **address book** (DNS) moves to Cloudflare, so Cloudflare can point the domain at the website it hosts.

### Where we are now

| Thing | Status |
|---|---|
| Website | ✅ Live at `https://holz-paletten-tara.de` and `https://www.holz-paletten-tara.de` (also still at the Worker's `workers.dev` test address) |
| Domain `holz-paletten-tara.de` | ✅ Owned and paid by the client at IONOS |
| Email (`…@holz-paletten-tara.de`) | ✅ Works, at IONOS, unchanged |
| Domain added to Cloudflare | ✅ **Active** since 25 Nov 2026 (first attempt was auto-deleted after 28 days pending; re-added 24 Nov) |
| Name server switch at IONOS | ✅ Done on 25 Nov 2026 (registry lists `magnolia` + `thomas`) |
| Domain connected to the website | ✅ Done on 25 Nov 2026 (`npx wrangler deploy`) |
| Always Use HTTPS in Cloudflare | ⏳ To do |
| Site config uses the new domain | ✅ Done (`site.config.mjs`); the contact **email address** on the site is still a placeholder |

**The switch is done.** Cloudflare now answers all DNS questions for the domain; the email answers are the same as IONOS gave before. Sections 5–6 below describe how we got here.

---

## 2. What DNS is (in this context)

You already know the core idea: **DNS maps human-readable names to the addresses computers use.** It works like a phone book.

But a domain's DNS entry holds more than "name → IP". It's a small **address book** answering different questions:

| Question | Answered by record type |
|---|---|
| Where is the website? | `A` / `AAAA` (or `CNAME`) |
| Where should email go? | `MX` |
| Which servers may send email for us? | `TXT` (SPF) |
| How do we prove an email is genuine? | `TXT`/`CNAME` (DKIM), `TXT` (DMARC) |
| Who keeps this address book? | `NS` (name servers) |

Each line in that address book is called a **DNS record**.

### How a visitor reaches the site (after the switch)

```
Browser: "Where is holz-paletten-tara.de?"
   │
   ▼
.de registry (DENIC):
   "Ask magnolia/thomas.ns.cloudflare.com"
   │
   ▼
Cloudflare name server:
   "Here, Cloudflare's address: 104.x.x.x"
   │
   ▼
Browser connects to Cloudflare
   │
   ▼
Cloudflare serves our dist/ files
```

Your computer remembers the answer for a while (see *TTL*), so this lookup doesn't repeat on every click.

### How an email reaches the client

```
Someone writes to info@holz-paletten-tara.de
   │
   ▼
Their mail server asks DNS:
   "MX record for holz-paletten-tara.de?"
   │
   ▼
Answer: mx00.ionos.de / mx01.ionos.de
   │
   ▼
Mail is delivered to the IONOS mailbox
```

This is why the **MX records must be in Cloudflare** before the switch. Otherwise, after the switch, nobody would know where the mail should go.

---

## 3. Record types we met, with our real examples

`@` means the domain itself (`holz-paletten-tara.de`). A name like `autodiscover` means the subdomain `autodiscover.holz-paletten-tara.de`.

### A: name → IPv4 address
```
@  A  217.160.0.85
```
Points the domain to a server by its IPv4 address. `217.160.0.85` is the **IONOS placeholder page** ("Diese Domain ist bereits registriert…").
→ **Deleted.** The website will be Cloudflare's job.

### AAAA: name → IPv6 address
```
@  AAAA  2001:8d8:100f:f000::200
```
Same as A, but for the newer, longer IPv6 addresses. Also the IONOS placeholder.
→ **Deleted**, for the same reason.

### CNAME: name → another name (an alias)
Instead of an IP, a CNAME says *"look up that other name instead"*. That's handy when someone else (here IONOS) manages the target and may change its IP.

```
autodiscover         CNAME  adsredir.ionos.info
s1-ionos._domainkey  CNAME  s1.dkim.ionos.com
s2-ionos._domainkey  CNAME  s2.dkim.ionos.com
s42582890._domainkey CNAME  s42582890.dkim.ionos.com
_domainconnect       CNAME  (IONOS helper)
```
- **autodiscover:** lets mail apps (Outlook, phones) set up the account automatically. → **Kept**, DNS only.
- **s1/s2-ionos._domainkey:** DKIM keys (see below). → **Kept**, DNS only.
- **s42582890._domainkey:** a third, account-specific DKIM name from the IONOS list. It has no key behind it today, but it's copied so nothing changes if IONOS starts using it. → **Added by us**, DNS only.
- **_domainconnect:** IONOS's helper for one-click setups. Harmless. → **Kept**, DNS only.

### MX: where email for the domain goes
```
@  MX  10  mx00.ionos.de
@  MX  10  mx01.ionos.de
```
`10` is the **priority**: lower = preferred. Both have 10, so mail is shared between them, and if one is down the other takes it.
→ **Kept**, unchanged.

### TXT: free text, used for rules and proofs

**SPF**: which servers may send email *as* this domain:
```
@  TXT  v=spf1 include:_spf-eu.ionos.com ~all
```
"Email from @holz-paletten-tara.de is genuine if it comes from IONOS's servers (`include:…`); treat anything else as suspicious (`~all`)." Stops spammers from easily faking the client's address.

**DMARC**: what receivers should do if a check fails:
```
_dmarc  TXT  v=DMARC1; p=none; fo=1
```
- `p=none`: only watch, don't reject (a safe start)
- `fo=1`: send failure reports if any check fails

→ Both **kept**, unchanged.

### DKIM: a digital signature on every email
IONOS signs each outgoing email with a secret key. The matching **public key** is published in DNS (here via the two `s1/s2-ionos._domainkey` CNAMEs pointing to IONOS). The receiver checks the signature: "really sent through IONOS for this domain, and not modified".

The names (`s1-ionos`, `s2-ionos`) are custom **selectors**, which is why Cloudflare's automatic scan **didn't find them**. We found them by asking the live DNS directly and added them by hand.
Without them: emails still arrive, but more often in **spam**.

### NS: who keeps the address book
```
Before:  ns1046.ui-dns.org   ns1086.ui-dns.biz
         ns1087.ui-dns.de    ns1107.ui-dns.com   ← IONOS
After:   magnolia.ns.cloudflare.com
         thomas.ns.cloudflare.com                ← Cloudflare
```
NS records aren't edited in the address book itself. They're registered with **DENIC through IONOS**. That's the one change we make at IONOS tomorrow.

---

## 4. Cloudflare terms from the screenshots

### Proxied (orange cloud) vs DNS only (grey cloud)
- **Proxied:** Cloudflare answers with **its own** addresses and visitors' web traffic **flows through Cloudflare**. You get the free certificate (HTTPS), caching, attack protection. Only works for **websites** (HTTP/HTTPS).
- **DNS only:** Cloudflare just **answers the question** ("mail goes to mx00.ionos.de") and steps aside. Required for everything that isn't a website.

That's why we switched `autodiscover` and `_domainconnect` to **DNS only** and added the DKIM records as **DNS only**: they're email-related. A proxied DKIM CNAME would stop receivers from reading the key.

### "holz-paletten-tara.de is not fully protected"
Cloudflare noticed that **every** record is DNS only. Correct for now: they're all email records. The warning disappears once the website records (domain + `www`) are created in step 7. Those are proxied automatically.

### "An A, AAAA or CNAME record for www is required…"
`www.holz-paletten-tara.de` has no record yet. It's created automatically when we connect `www` to the website (step 7).

### TTL ("1" / "Auto")
**T**ime **T**o **L**ive: how long others may **remember** an answer before asking again. Cloudflare shows `1` = **Auto** (about 5 minutes). Short TTLs make changes show up quickly.

### "DNS Setup: Full"
Cloudflare manages the **whole** address book, which is why the name servers must change. Cloudflare's website hosting (Workers custom domains) requires this.

### magnolia & thomas
`magnolia.ns.cloudflare.com` and `thomas.ns.cloudflare.com` are **Cloudflare's name servers assigned to your account**. The names are just labels: every account gets a pair of such names. After the switch, these two servers answer every DNS question about `holz-paletten-tara.de`.

### "Make sure DNSSEC is off"
DNSSEC adds digital signatures to DNS answers. If it were **on** at IONOS during the switch, the old signatures wouldn't match Cloudflare's answers and the domain would stop working for many visitors.
**Checked: it's off** (no `DS` record at DENIC). Nothing to do. It can be turned on later in Cloudflare.

### "Only allow Cloudflare IP addresses at your origin"
Only for sites running on **their own server** behind Cloudflare. Our site **is** on Cloudflare (no separate server) → **ignore**.

### "Connect" vs "Transfer" vs "Buy" (Add a site screen)
- **Connect** (chosen): Cloudflare keeps the address book; the domain contract stays at IONOS.
- **Transfer:** would move the **domain contract** to Cloudflare (not possible for `.de`, and it would affect the client's IONOS package).
- **Buy:** a new domain. Not needed.

### AI crawler settings
- **Search: Allow** (Google/Bing must index the site)
- **Agent / Training: Allow** (AI assistants may read and mention it)

Bot Preference Sync adds the same rules to the top of our `robots.txt`.

---

## 5. What we did, step by step

1. **Built and uploaded the site**
   `npm run build` → `npx wrangler deploy`
   → Worker `holzpalettentara`, live on `workers.dev`
   (config: `wrangler.jsonc` → folder `dist/`)

2. **Checked the domain**
   `holz-paletten-tara.de` → already registered at IONOS, mail at IONOS, placeholder website, no DNSSEC.
   → It's the client's domain; nothing to buy.

3. **Added the domain to Cloudflare** ("Connect a domain", Free plan, automatic import)

4. **Cleaned up the imported records**

| Record | Action | Why |
|---|---|---|
| `A 217.160.0.85` | deleted | IONOS placeholder page |
| `AAAA 2001:8d8:…` | deleted | IONOS placeholder page |
| `autodiscover` CNAME | → DNS only | email app setup |
| `_domainconnect` CNAME | → DNS only | IONOS helper |
| `s1-ionos._domainkey` | kept, DNS only | DKIM (email signature) |
| `s2-ionos._domainkey` | kept, DNS only | DKIM (email signature) |
| `s42582890._domainkey` | **added**, DNS only | DKIM, on the IONOS list but missed by the scan |
| `TXT _dep_ws_mutex` | not copied | internal entry for the IONOS placeholder page |
| 2 × `MX` | kept | email delivery |
| `TXT` SPF, `_dmarc` | kept | email trust |

5. **Got the name servers:** `magnolia` + `thomas` (`.ns.cloudflare.com`). The domain is now **Pending** in Cloudflare.

---

## 6. What happens next (tomorrow, with the client)

### Step A: at IONOS (the client logs in)
Labels as in IONOS's help article "Eigene Nameserver für eine Domain verwenden".

1. **Domains & SSL** → row `holz-paletten-tara.de` → **Aktionen** (gear icon) → **Nameserver**.
   Shortcut after login: `https://mein.ionos.de/start-with-domain/edit-nameservers`
2. Click **Benutzerdefinierte Nameserver verwenden**.
3. **Nameserver 1:** `magnolia.ns.cloudflare.com` · **Nameserver 2:** `thomas.ns.cloudflare.com` · leave **Nameserver 3** and **4** empty.
4. **Speichern** (save). The warning that IONOS DNS settings stop being used is expected.

`.de` domains: the registry (DENIC) tests the new name servers first. If the test fails, IONOS shows the status **"Ungültige DNS-Einstellungen"**. Fix: same page → **Einstellungen zurücksetzen** (back to IONOS name servers). Optional test beforehand: `https://www.denic.de/service/tools/nast/` with the domain and the two name servers.

After the switch, DNS records can still be edited at IONOS, but they are no longer visible on the internet: every future DNS change is made in Cloudflare.

Don't buy anything (SSL packages aren't needed) and don't cancel anything; email stays in the same package.

### Step B: in Cloudflare
Click **"I updated my nameservers"**.

### Step C: wait
IONOS reports the change to DENIC; DNS servers worldwide gradually forget the old answer. Usually **15 minutes to a few hours**, at most about **24 hours**. Cloudflare emails you when the domain is **Active**. Email keeps working throughout: both IONOS and Cloudflare give the same email answers.

### Step D: connect the website
Only after Cloudflare shows the domain as **Active**, run in the project folder:

```
npx wrangler deploy
```

`wrangler.jsonc` lists `holz-paletten-tara.de` and `www.holz-paletten-tara.de` as custom domains, so this one command uploads the current build and attaches both. Cloudflare creates the website records (proxied) and a **free HTTPS certificate** automatically; the certificate can take a few minutes.

Then in Cloudflare: domain → **SSL/TLS → Edge Certificates → Always Use HTTPS → On**.

### Step E: update the site and check
- Put the client's real email address into `content/site.json` → `npm run build` → `npx wrangler deploy`
- Open `https://holz-paletten-tara.de` and `/en/`
- Send an email **to** and **from** the client's address
- Later: Google Search Console → add the domain → submit `sitemap.xml`

### If something goes wrong
Put the four IONOS name servers back at IONOS (`ns1046.ui-dns.org`, `ns1086.ui-dns.biz`, `ns1087.ui-dns.de`, `ns1107.ui-dns.com`). Everything returns to how it was before.

---

## 7. Check it yourself

In a terminal (Windows):

```
nslookup -type=NS holz-paletten-tara.de
nslookup -type=MX holz-paletten-tara.de
nslookup holz-paletten-tara.de
```

- **NS** shows `ui-dns` (before) or `magnolia`/`thomas` (after the switch)
- **MX** must always show `mx00/mx01.ionos.de`
- The last one shows the website address (Cloudflare's after step D)

Websites: **dnschecker.org** or **whatsmydns.net** show what DNS servers around the world currently answer. That's useful while waiting in step C.

---

## 8. Mini glossary

- **Domain:** the name (`holz-paletten-tara.de`)
- **Registry:** keeps all domains of one ending (DENIC for `.de`)
- **Registrar:** where you buy/rent a domain (IONOS)
- **DNS:** the address book of a domain
- **Name server:** the server that answers questions about that address book
- **Record:** one line in the address book (A, AAAA, CNAME, MX, TXT, NS)
- **Apex / `@`:** the domain without a prefix (`holz-paletten-tara.de`)
- **Subdomain:** a prefix (`www.`, `autodiscover.`)
- **Proxy (orange cloud):** web traffic goes through Cloudflare
- **TTL:** how long an answer may be cached
- **SPF / DKIM / DMARC:** email trust: allowed senders / signature / policy
- **DNSSEC:** signatures on DNS answers (off here)
- **Propagation:** the waiting time until everyone sees new DNS answers
- **Worker:** Cloudflare's hosting product our site runs on
- **workers.dev:** Cloudflare's free test address for a Worker

---

## References

- [What is DNS? (Cloudflare Learning)](https://www.cloudflare.com/learning/dns/what-is-dns/)
- [DNS records explained (Cloudflare Learning)](https://www.cloudflare.com/learning/dns/dns-records/)
- [DNS record types (Cloudflare docs)](https://developers.cloudflare.com/dns/manage-dns-records/reference/dns-record-types/)
- [Proxy status: proxied vs DNS only](https://developers.cloudflare.com/dns/proxy-status/)
- [Full setup: change your name servers](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)
- [DNSSEC (Cloudflare docs)](https://developers.cloudflare.com/dns/dnssec/)
- [Workers custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [SPF, DKIM, DMARC explained (Cloudflare Learning)](https://www.cloudflare.com/learning/email-security/dmarc-dkim-spf/)
- [DENIC, the .de registry](https://www.denic.de/)
