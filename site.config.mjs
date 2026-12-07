// Build configuration for site-kit (see BUILD.md). Everything not set here uses
// the defaults in packages/site-kit/src/config.js.
import { defineConfig } from "site-kit";

export default defineConfig({
  baseUrl: "https://holz-paletten-tara.de/",

  // The first language is the default: served at the root and used as x-default.
  languages: [
    { code: "de", locale: "de_DE", path: "", label: "DE" },
    { code: "en", locale: "en_US", path: "en/", label: "EN" },
    { code: "pl", locale: "pl_PL", path: "pl/", label: "PL" },
    { code: "fr", locale: "fr_FR", path: "fr/", label: "FR" },
  ],

  assets: {
    // Not referenced by any page; kept as sources only.
    exclude: ["palets.jpeg", "stub-logo.png", "fonts/*.txt"],
    overrides: {
      // og:image / twitter:image: social networks expect JPEG/PNG around 1200px wide.
      "hero-banner.jpeg": { format: "jpeg", quality: 82, widths: [1200] },
      // Map shapes don't need sub-pixel precision; 1 decimal keeps borders exact at display size.
      "europe-map.svg": { floatPrecision: 1 },
      // Hero background: sits behind a dark gradient, so a lower bitrate is invisible.
      "video_proces_1.mp4": { maxWidth: 1280, crf: 30 },
    },
  },

  styles: { entries: { "main.css": "src/styles/main.css" } },
  scripts: { entries: { "main.js": "src/scripts/main.js" } },

  icons: { packages: ["@fortawesome/free-solid-svg-icons"] },

  check: {
    lengths: {
      "meta.title": [50, 60],
      "meta.description": [150, 160],
    },
  },
});
