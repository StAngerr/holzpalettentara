---
name: deploy
description: Pre-flight checks, then publish the site to GitHub Pages with npm run deploy (build + gh-pages -d dist). Only run when the user explicitly asks to deploy or publish.
disable-model-invocation: true
allowed-tools: Read Bash Grep Glob
---

Deploy the site to GitHub Pages. This publishes it publicly, so stop and report instead of improvising when a
check fails.

## 1. Pre-flight (all must pass)

1. `git status`: working tree clean, and the branch is `main` and up to date with `origin/main`. If not,
   tell the user what's uncommitted or unpushed and ask how to proceed.
2. `npm run check` returns 0 errors.
3. `npm run build` ends with `check 0 error(s)` (it also validates links, JSON-LD and headings in `dist/`).
4. `git status` again. If the build changed `dist/`, the committed `dist/` was stale. Tell the user and offer to
   commit the rebuilt `dist/` before deploying, so `main` matches what goes live.
5. Tell the user about these known gaps (see `TODO.md`) if they're still open, and don't
   fix them silently as part of the deploy:
   - there's no `CNAME`. Without the custom domain the site lives under a sub-path, where canonical/hreflang/og
     URLs (`holzpalettentara.de`) don't match;
   - placeholder partner icons, and whether the info@holzpalettentara.de mailbox exists and is monitored.

## 2. Confirm

Summarize what will go live: the commit hash, languages built and any open known gaps. Then ask the user for an
explicit "yes, deploy". Don't run step 3 without it.

## 3. Deploy

```bash
npm run deploy
```

This runs the full build again and force-updates the `gh-pages` branch on `origin`
(`github.com/StAngerr/holzpalettentara`).

## 4. Verify

- `git log -1 --format="%h %s %cr" origin/gh-pages` should show a fresh "Updates" commit.
- `git ls-tree -r --name-only origin/gh-pages` should list `index.html`, `en/`, `pl/`, `fr/`, `assets/`,
  `sitemap.xml` and `robots.txt`.
- If the user gives the live URL, load `/` and one language page in the browser and check that it renders.
  GitHub Pages can take a minute or two to update.

Report the result, including anything that failed.
