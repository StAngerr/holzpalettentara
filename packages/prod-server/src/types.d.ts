// Types for prod-server. JavaScript files reference them via JSDoc; `npm run typecheck` verifies them.

/** Response behaviour of a kind of host. "cdn" = what a well-configured CDN does. */
export type PresetName = "cdn" | "github-pages" | "no-cache";

export interface CacheControlRules {
  /** HTML documents (entry points, must revalidate so new deploys show up). */
  html: string;
  /** Files whose name contains a content hash (safe to cache forever). */
  hashed: string;
  /** Everything else (robots.txt, unhashed images…). */
  other: string;
}

export interface CompressionOptions {
  brotli: boolean;
  gzip: boolean;
  /** Smaller files are sent uncompressed (bytes). */
  threshold: number;
}

export interface HeaderRule {
  /** Glob against the URL path: `*` = one segment, `**` = any depth. E.g. "/assets/**". */
  match: string;
  headers: Record<string, string>;
}

export interface ServerOptions {
  /** Folder to serve at the web root. */
  dir: string;
  /** 0 = pick a free port. */
  port: number;
  host: string;
  /** HTTPS + HTTP/2 with a generated, self-signed localhost certificate (like a real CDN). */
  http2: boolean;
  preset: PresetName;
  /** Milliseconds added before every response (simulates distance to the CDN edge). */
  latency: number;
  /** Regex source that detects content-hashed file names (→ cacheControl.hashed). */
  hashedPattern: string;
  cacheControl: CacheControlRules;
  compression: CompressionOptions;
  /** Extra response headers per URL pattern, applied in order. */
  headers: HeaderRule[];
  /** Serve /about from about.html when no folder exists. */
  cleanUrls: boolean;
  /** File (relative to dir) sent with status 404, if it exists. */
  notFound: string;
  /** Print one line per request. */
  log: boolean;
  /** Where the generated certificate and Lighthouse reports go. */
  cacheDir: string;
}

export type FormFactor = "mobile" | "desktop";

export interface MeasureOptions {
  /** URL paths (e.g. "/", "/en/") or absolute URLs. Empty = "/". */
  pages: string[];
  /** Measure every index.html found in the served folder. */
  all: boolean;
  formFactors: FormFactor[];
  /** Runs per page and form factor; the median (by performance score) is reported. */
  runs: number;
  categories: string[];
  /** Exit with an error if a performance score is below this (0–100). */
  minScore?: number;
  /** Report folder; default <cacheDir>/lighthouse/<timestamp>. */
  outDir?: string;
}

export interface MeasureResult {
  url: string;
  formFactor: FormFactor;
  scores: Record<string, number | null>;
  metrics: Record<string, number | undefined>;
  report: string;
}

export type UserOptions = Partial<Omit<ServerOptions, "cacheControl" | "compression">> & {
  cacheControl?: Partial<CacheControlRules>;
  compression?: Partial<CompressionOptions>;
  measure?: Partial<MeasureOptions>;
};
