// Types for site-kit. JavaScript files reference them via JSDoc
// (`@typedef {import("./types.js").X} X`); `npm run typecheck` verifies them.

export interface Language {
  /** ISO language code, used for <html lang>, hreflang and the locale file name. */
  code: string;
  /** Open Graph locale, e.g. "de_DE". */
  locale: string;
  /** Output folder relative to the site root: "" for the root language, "en/" for /en/. */
  path: string;
  /** Short label for language switchers, e.g. "DE". */
  label: string;
}

export interface ImageOptions {
  /** Output format. "original" keeps the source format. */
  format?: "webp" | "avif" | "jpeg" | "png" | "original";
  quality?: number;
  /** Variant widths (px). Widths above the source width are dropped; the source width (capped at the largest) is always included. */
  widths?: number[];
}

export interface SvgOptions {
  /** Decimal places kept in path data. Lower = smaller file, coarser shapes. */
  floatPrecision?: number;
}

export interface VideoOptions {
  /** Re-encode with ffmpeg (H.264 MP4). false = copy the file unchanged. */
  enabled?: boolean;
  maxWidth?: number;
  /** x264 constant rate factor: 18 = near lossless, 28–32 = small background video. */
  crf?: number;
  preset?: "ultrafast" | "superfast" | "veryfast" | "faster" | "fast" | "medium" | "slow" | "slower" | "veryslow";
  /** Keep the audio track. Background videos play muted, so the default drops it. */
  audio?: boolean;
}

/** Per-file options, keyed by path relative to the assets folder (e.g. "hero-banner.jpeg"). */
export type AssetOverride = ImageOptions & SvgOptions & VideoOptions;

export interface UserConfig {
  /** Production URL with trailing slash, e.g. "https://example.com/". Used for canonical, hreflang, sitemap, og:image. */
  baseUrl: string;
  /** First entry is the default language (served at path "", used for x-default). */
  languages: Language[];
  paths?: Partial<Paths>;
  assets?: {
    /** Folder inside the output dir for every generated file (assets, CSS, JS). */
    outDir?: string;
    /** Delete generated assets that no page or stylesheet references. */
    prune?: boolean;
    /** Glob patterns (relative to the assets folder) that are never processed. */
    exclude?: string[];
    images?: ImageOptions;
    svg?: SvgOptions;
    video?: VideoOptions;
    overrides?: Record<string, AssetOverride>;
  };
  styles?: {
    /** Output name → source file, e.g. { "main.css": "src/styles/main.css" }. */
    entries?: Record<string, string>;
  };
  scripts?: {
    /** Output name → source file, e.g. { "main.js": "src/scripts/main.js" }. */
    entries?: Record<string, string>;
  };
  pages?: {
    /** Collapse whitespace and drop comments in the generated HTML. */
    minify?: boolean;
  };
  icons?: {
    /** npm packages with Font Awesome style icon definitions, searched in order. */
    packages?: string[];
  };
  seo?: {
    sitemap?: boolean;
    robots?: boolean;
    /** Extra lines appended to robots.txt. */
    robotsExtra?: string[];
  };
  check?: {
    /** Dot paths in the locale files with a [min, max] character range, e.g. { "meta.title": [50, 60] }. */
    lengths?: Record<string, [number, number]>;
  };
}

export interface Paths {
  /** Templates root: layouts, partials, sections. */
  src: string;
  /** Every .njk file in here becomes a page (index.njk → index.html, about.njk → about/index.html). */
  pages: string;
  /** One JSON file per language: <code>.json. */
  locales: string;
  /** Non-translated site facts (name, contact, address…), available as `site` in templates. */
  siteData: string;
  /** Source assets. Never modified; processed copies go to the output folder. */
  assets: string;
  /** Build output. Wiped on every full build. */
  out: string;
  /** Processed-asset cache, so unchanged images/videos are not re-encoded. */
  cache: string;
}

export interface ResolvedConfig extends Required<Omit<UserConfig, "paths">> {
  root: string;
  configFile: string;
  /** Absolute paths. */
  paths: Paths;
  assets: Required<NonNullable<UserConfig["assets"]>>;
  styles: Required<NonNullable<UserConfig["styles"]>>;
  scripts: Required<NonNullable<UserConfig["scripts"]>>;
  pages: Required<NonNullable<UserConfig["pages"]>>;
  icons: Required<NonNullable<UserConfig["icons"]>>;
  seo: Required<NonNullable<UserConfig["seo"]>>;
  check: Required<NonNullable<UserConfig["check"]>>;
}

export interface ManifestFile {
  /** Output path relative to the output dir, posix separators. */
  file: string;
  width?: number;
  height?: number;
}

export interface ManifestEntry extends ManifestFile {
  type: "image" | "svg" | "video" | "file" | "style" | "script";
  /** Responsive variants (images only), smallest first. The entry itself is the largest. */
  variants?: ManifestFile[];
}

export interface PageInfo {
  /** Page name from the file name: "index", "about". */
  name: string;
  lang: string;
  locale: string;
  /** Output file relative to the output dir, e.g. "en/index.html". */
  outputPath: string;
  /** Absolute canonical URL. */
  url: string;
  isDefaultLanguage: boolean;
}

export type StepName = "assets" | "styles" | "scripts" | "pages" | "seo" | "prune";

export interface BuildOptions {
  mode?: "build" | "dev";
  /** Run only these steps (plus the ones they need). */
  only?: StepName[];
  /** Run the dist checks after a full build. */
  check?: boolean;
}
