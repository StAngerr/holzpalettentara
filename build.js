#!/usr/bin/env node
/**
 * build.js — static site builder
 *
 * Reads template.html + translations/*.json and writes one fully-rendered
 * HTML file per language:
 *
 *   dist/index.html      → DE  (root, canonical, hreflang x-default)
 *   dist/en/index.html   → EN
 *   dist/pl/index.html   → PL
 *   dist/fr/index.html   → FR
 *
 * Token syntax:  {{key.subkey}}
 * Nested objects are supported up to arbitrary depth via dot notation.
 *
 * Usage:
 *   node build.js
 */

const fs = require("fs");
const path = require("path");

// ─── Configuration ─────────────────────────────────────────────────────────

const TEMPLATE_PATH = path.join(__dirname, "template.html");
const TRANSLATIONS_DIR = path.join(__dirname, "translations");
const OUTPUT_DIR = path.join(__dirname, "dist");

/** Map language code → output path (relative to OUTPUT_DIR) */
const LANGUAGES = {
  de: "index.html", // root — canonical URL is holzpalettentara.de/
  en: "en/index.html",
  pl: "pl/index.html",
  fr: "fr/index.html",
};

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Resolve a dot-notation key path against a nested object.
 * Returns undefined if the path doesn't exist.
 */
function resolve(obj, keyPath) {
  return keyPath.split(".").reduce((acc, part) => {
    if (acc == null) return undefined;
    return acc[part];
  }, obj);
}

/**
 * Replace every {{key.subkey}} token in `template` with the corresponding
 * value from the `data` object.  Unknown tokens are left as-is so they are
 * easy to spot.
 */
function render(template, data) {
  return template.replace(/\{\{([^}]+)\}\}/g, (match, keyPath) => {
    const value = resolve(data, keyPath.trim());
    if (value === undefined) {
      console.warn(`  ⚠  Unknown token: ${match}`);
      return match;
    }
    return value;
  });
}

/**
 * Recursively create a directory (equivalent to mkdir -p).
 */
function mkdirp(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Recursively copy a directory tree from src to dest.
 */
function copyDir(src, dest) {
  mkdirp(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// ─── Build ──────────────────────────────────────────────────────────────────

function build() {
  console.log("🔨  Building static pages…\n");

  if (!fs.existsSync(TEMPLATE_PATH)) {
    console.error("❌  template.html not found at:", TEMPLATE_PATH);
    process.exit(1);
  }

  const template = fs.readFileSync(TEMPLATE_PATH, "utf8");

  for (const [lang, outputRelPath] of Object.entries(LANGUAGES)) {
    const translationPath = path.join(TRANSLATIONS_DIR, `${lang}.json`);

    if (!fs.existsSync(translationPath)) {
      console.warn(`⚠  No translation file for "${lang}", skipping.`);
      continue;
    }

    let data;
    try {
      data = JSON.parse(fs.readFileSync(translationPath, "utf8"));
    } catch (err) {
      console.error(`❌  Failed to parse ${translationPath}:`, err.message);
      process.exit(1);
    }

    const rendered = render(template, data);

    const outputPath = path.join(OUTPUT_DIR, outputRelPath);
    mkdirp(path.dirname(outputPath));
    fs.writeFileSync(outputPath, rendered, "utf8");

    console.log(`  ✅  [${lang.toUpperCase()}]  →  dist/${outputRelPath}`);
  }

  // Copy assets into dist/ so all pages can reference them
  const srcAssets = path.join(__dirname, "assets");
  const destAssets = path.join(OUTPUT_DIR, "assets");
  if (fs.existsSync(srcAssets)) {
    copyDir(srcAssets, destAssets);
    console.log("\n  ✅  assets/  →  dist/assets/");
  } else {
    console.warn("\n  ⚠  No assets/ folder found at project root — skipping.");
  }

  // Write CNAME for GitHub Pages custom domain
  // Uncomment when holzpalettentara.de DNS is pointed at GitHub Pages:
  // fs.writeFileSync(path.join(OUTPUT_DIR, "CNAME"), "holzpalettentara.de", "utf8");

  console.log("\n✨  Build complete.");
}

build();
