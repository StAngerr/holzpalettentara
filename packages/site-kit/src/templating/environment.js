// @ts-check
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import nunjucks from "nunjucks";
import { packageVersion, relativeUrl } from "../util.js";

/** @typedef {import("../context.js").BuildContext} BuildContext */
/** @typedef {import("../types.js").PageInfo} PageInfo */

/** Generic templates shipped with site-kit (document shell, SEO head, JSON-LD). */
export const KIT_TEMPLATES = fileURLToPath(new URL("../../templates", import.meta.url));

const MIME = /** @type {Record<string, string>} */ ({
  svg: "image/svg+xml", png: "image/png", ico: "image/x-icon", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg",
});

/** @param {unknown} value */
export function escapeAttr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * JSON that is safe inside <script> (no "</script>", no HTML-significant characters).
 * @param {unknown} value
 */
export function jsonForHtml(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Nunjucks environment with site-kit's helpers. Helpers that produce URLs need the
 * page being rendered, which the pages step sets in `state.page` before each render.
 * Search order: the site's src/ first, then site-kit's templates (so sites can override them).
 * @param {BuildContext} ctx
 * @param {{ page: PageInfo | null }} state
 */
export function createEnvironment(ctx, state) {
  const { config, manifest } = ctx;
  const loader = new nunjucks.FileSystemLoader([config.paths.src, KIT_TEMPLATES], { noCache: true });
  const env = new nunjucks.Environment(loader, { autoescape: true, throwOnUndefined: true, trimBlocks: true, lstripBlocks: true });
  const icons = createIcons(config);
  const safe = (/** @type {string} */ html) => new nunjucks.runtime.SafeString(html);

  /** URL of an output file, relative to the page being rendered. */
  const fileUrl = (/** @type {string} */ file) => {
    if (!state.page) throw new Error("URL helpers can only be used while rendering a page");
    return relativeUrl(state.page.outputPath, file);
  };

  // {{ value | json }} — embed data in <script type="application/json|ld+json">.
  env.addFilter("json", (value) => safe(jsonForHtml(value)));
  // {{ "64739 Höchst i. Odw." | nowrap }} — keep a phrase on one line.
  env.addFilter("nowrap", (value) => String(value).replace(/ /g, " "));

  // {{ asset('logo.svg') }} — relative URL of the processed (hashed) file.
  env.addGlobal("asset", (/** @type {string} */ name) => fileUrl(manifest.use(name).file));
  // {{ assetUrl('hero.jpeg') }} — absolute URL (og:image, JSON-LD).
  env.addGlobal("assetUrl", (/** @type {string} */ name) => config.baseUrl + manifest.use(name).file);
  // {{ srcset('photo.jpg') }} — "a-480w.webp 480w, a-960w.webp 960w".
  env.addGlobal("srcset", (/** @type {string} */ name) => srcsetOf(manifest.use(name), fileUrl));
  // {{ image('photo.jpg', { alt: t.alt, sizes: "50vw", class: "…", loading: "lazy" }) }}
  env.addGlobal("image", (/** @type {string} */ name, /** @type {Record<string, unknown>} */ attrs = {}) => {
    if (!("alt" in attrs)) throw new Error(`image("${name}") needs an alt (use alt: "" for decorative images)`);
    const entry = manifest.use(name);
    const { sizes, width, height, ...rest } = attrs;
    const multi = (entry.variants?.length || 0) > 1;
    /** @type {Record<string, unknown>} */
    const all = {
      src: fileUrl(entry.file),
      srcset: multi ? srcsetOf(entry, fileUrl) : undefined,
      sizes: multi ? sizes || "100vw" : undefined,
      width: width ?? entry.width,
      height: height ?? entry.height,
      decoding: "async",
      ...rest,
    };
    const html = Object.entries(all)
      .filter(([, v]) => v !== undefined && v !== null && v !== false)
      .map(([k, v]) => (v === true ? k : `${k}="${escapeAttr(v)}"`))
      .join(" ");
    return safe(`<img ${html} />`);
  });
  // {{ icon('check', 'mt-1 text-blue-900') }} — inline SVG from config.icons.packages.
  env.addGlobal("icon", (/** @type {string} */ name, /** @type {string} */ classes = "") => safe(icons.svg(name, classes)));
  env.addGlobal("iconCredits", () => safe(icons.credits()));
  env.addGlobal("mimeType", (/** @type {string} */ name) => MIME[path.extname(name).slice(1).toLowerCase()] || "application/octet-stream");
  // {{ url('en/') }} — relative link to another page of the site ("" = home of the default language).
  env.addGlobal("url", (/** @type {string} */ sitePath) => {
    const target = path.posix.join(sitePath, "index.html");
    return fileUrl(target).replace(/index\.html$/, "") || "./";
  });

  return env;
}

/**
 * @param {import("../types.js").ManifestEntry} entry
 * @param {(file: string) => string} fileUrl
 */
function srcsetOf(entry, fileUrl) {
  const variants = entry.variants?.length ? entry.variants : [entry];
  return variants.map((v) => `${fileUrl(v.file)} ${v.width}w`).join(", ");
}

/**
 * Font Awesome style icon packages (exports like `faCheck = { icon: [w, h, _, _, pathData] }`),
 * resolved from the site's own node_modules.
 * @param {import("../types.js").ResolvedConfig} config
 */
function createIcons(config) {
  const require = createRequire(path.join(config.root, "package.json"));
  const packs = config.icons.packages.map((name) => ({
    name,
    version: packageVersion(name, require.resolve(name)),
    icons: require(name),
  }));

  return {
    /** @param {string} name kebab-case, e.g. "arrow-right" @param {string} classes */
    svg(name, classes) {
      const exportName = "fa" + name.replace(/(?:^|-)([a-z0-9])/g, (_, c) => c.toUpperCase());
      for (const pack of packs) {
        const def = pack.icons[exportName];
        if (!def?.icon) continue;
        const [width, height, , , pathData] = def.icon;
        const paths = (Array.isArray(pathData) ? pathData : [pathData]).map((d) => `<path fill="currentColor" d="${d}"/>`).join("");
        const cls = escapeAttr(`icon ${classes}`.trim());
        return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">${paths}</svg>`;
      }
      throw new Error(`Unknown icon "${name}" (looked for ${exportName} in ${config.icons.packages.join(", ") || "no icon packages — set icons.packages"})`);
    },
    credits() {
      if (!packs.length) return "";
      const list = packs.map((p) => `${p.name}@${p.version}`).join(", ");
      const fa = packs.some((p) => p.name.startsWith("@fortawesome/")) ? " · Font Awesome Free by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free" : "";
      return `<!--! Icons: ${list}${fa} -->`;
    },
  };
}
