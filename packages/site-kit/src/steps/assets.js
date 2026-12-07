// @ts-check
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { optimize as svgo } from "svgo";
import ffmpegStatic from "ffmpeg-static";
import { glob } from "tinyglobby";
import { contentHash, exists, formatBytes, hashKey, hashedName, mapLimit, packageVersion, writeFile } from "../util.js";

/** @typedef {import("../context.js").BuildContext} BuildContext */
/** @typedef {import("../types.js").AssetOverride} AssetOverride */
/** @typedef {import("../types.js").ManifestEntry} ManifestEntry */
/** @typedef {{ suffix: string, ext: string, data: Buffer, width?: number, height?: number }} Output */
/** @typedef {"image" | "svg" | "video" | "file"} Kind */

// ffmpeg-static is CommonJS (module.exports = path) but its typings declare an ES
// default export; at runtime the default import is the path string.
const ffmpegPath = /** @type {string | null} */ (/** @type {unknown} */ (ffmpegStatic));

// Bump to invalidate every cached asset (e.g. after changing a processor).
const CACHE_VERSION = 1;
const versionOf = (/** @type {string} */ name) => packageVersion(name, fileURLToPath(import.meta.resolve(name)));
const TOOL_VERSIONS = {
  image: `sharp ${sharp.versions.sharp} vips ${sharp.versions.vips}`,
  svg: `svgo ${versionOf("svgo")}`,
  video: `ffmpeg-static ${versionOf("ffmpeg-static")}`,
  file: "copy",
};

const KINDS = /** @type {Record<string, Kind>} */ ({
  jpg: "image", jpeg: "image", png: "image", webp: "image", avif: "image", tif: "image", tiff: "image",
  svg: "svg",
  mp4: "video", mov: "video", webm: "video", m4v: "video",
});

/**
 * Process every file in the assets folder into the output folder and register it
 * in the manifest. Originals are never touched.
 * @param {BuildContext} ctx
 */
export async function processAssets(ctx) {
  const { config, manifest } = ctx;
  const srcDir = config.paths.assets;
  if (!(await exists(srcDir))) return { files: 0 };

  const files = await glob(["**/*"], { cwd: srcDir, onlyFiles: true, ignore: config.assets.exclude });
  let cachedCount = 0;
  let inBytes = 0;
  let outBytes = 0;

  await mapLimit(files.sort(), 4, async (rel) => {
    const kind = KINDS[path.extname(rel).slice(1).toLowerCase()] || "file";
    const opts = optionsFor(config, kind, rel);
    const input = await fs.readFile(path.join(srcDir, rel));
    const key = hashKey(CACHE_VERSION, kind, TOOL_VERSIONS[kind], opts, input);

    const { outputs, cached } = await withCache(path.join(config.paths.cache, "assets", key), () =>
      PROCESSORS[kind](input, opts, path.join(srcDir, rel)),
    );
    if (cached) cachedCount++;
    inBytes += input.length;

    const written = await Promise.all(
      outputs.map(async (o) => {
        const file = path.posix.join(config.assets.outDir, hashedName(rel, contentHash(o.data), { suffix: o.suffix, ext: o.ext }));
        await writeFile(path.join(config.paths.out, file), o.data);
        outBytes += o.data.length;
        return { file, width: o.width, height: o.height };
      }),
    );

    // The largest output is the default file; images also list all variants.
    written.sort((a, b) => (a.width || 0) - (b.width || 0));
    const main = written[written.length - 1];
    /** @type {ManifestEntry} */
    const entry = { type: kind, ...main };
    if (kind === "image") entry.variants = written;
    manifest.set(rel, entry);
  });

  return {
    files: files.length,
    summary: `${files.length} files (${files.length - cachedCount} processed, ${cachedCount} cached) · ${formatBytes(inBytes)} → ${formatBytes(outBytes)}`,
  };
}

/**
 * Defaults for the asset kind, overridden per file via config.assets.overrides.
 * @param {import("../types.js").ResolvedConfig} config
 * @param {Kind} kind
 * @param {string} rel
 * @returns {AssetOverride}
 */
function optionsFor(config, kind, rel) {
  const defaults = kind === "image" ? config.assets.images : kind === "svg" ? config.assets.svg : kind === "video" ? config.assets.video : {};
  return { ...defaults, ...(config.assets.overrides[rel] || {}) };
}

/**
 * Return cached outputs for `dir`, or produce and store them.
 * @param {string} dir
 * @param {() => Promise<Output[]>} produce
 * @returns {Promise<{ outputs: Output[], cached: boolean }>}
 */
async function withCache(dir, produce) {
  const metaFile = path.join(dir, "meta.json");
  if (await exists(metaFile)) {
    const meta = JSON.parse(await fs.readFile(metaFile, "utf8"));
    const outputs = await Promise.all(
      meta.outputs.map(async (/** @type {any} */ o) => ({ ...o, data: await fs.readFile(path.join(dir, o.cacheName)) })),
    );
    return { outputs, cached: true };
  }
  const outputs = await produce();
  const meta = { outputs: outputs.map(({ data, ...o }, i) => ({ ...o, cacheName: `${i}.${o.ext}` })) };
  await Promise.all(outputs.map((o, i) => writeFile(path.join(dir, `${i}.${o.ext}`), o.data)));
  await writeFile(metaFile, JSON.stringify(meta)); // written last: marks the entry complete
  return { outputs, cached: false };
}

/** @type {Record<Kind, (input: Buffer, opts: AssetOverride, srcFile: string) => Promise<Output[]>>} */
const PROCESSORS = {
  image: processImage,
  svg: async (input, opts) => {
    const { data } = svgo(input.toString("utf8"), {
      multipass: true,
      floatPrecision: opts.floatPrecision,
      plugins: ["preset-default"],
    });
    return [{ suffix: "", ext: "svg", data: Buffer.from(data) }];
  },
  video: processVideo,
  file: async (input, _opts, srcFile) => [{ suffix: "", ext: path.extname(srcFile).slice(1), data: input }],
};

/**
 * Resize to every configured width (never upscaling) and convert the format.
 * @param {Buffer} input
 * @param {AssetOverride} opts
 * @returns {Promise<Output[]>}
 */
async function processImage(input, opts) {
  const meta = await sharp(input).metadata();
  // EXIF orientations 5–8 are rotated 90°, so width and height swap after rotate().
  const sourceWidth = (meta.orientation || 1) >= 5 ? meta.height : meta.width;
  if (!sourceWidth) throw new Error("could not read image size");

  const format = opts.format === "original" || !opts.format ? normaliseFormat(meta.format) : opts.format;
  const configured = (opts.widths && opts.widths.length ? opts.widths : [sourceWidth]).slice().sort((a, b) => a - b);
  const largest = Math.min(sourceWidth, configured[configured.length - 1]);
  const widths = [...new Set([...configured.filter((w) => w < largest), largest])];

  return Promise.all(
    widths.map(async (width) => {
      let pipeline = sharp(input).rotate().resize({ width, withoutEnlargement: true });
      const quality = opts.quality;
      if (format === "webp") pipeline = pipeline.webp({ quality, effort: 5 });
      else if (format === "avif") pipeline = pipeline.avif({ quality, effort: 4 });
      else if (format === "jpeg") pipeline = pipeline.jpeg({ quality, mozjpeg: true });
      else pipeline = pipeline.png({ compressionLevel: 9, effort: 8 });
      const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
      return { suffix: `-${width}w`, ext: format === "jpeg" ? "jpg" : format, data, width: info.width, height: info.height };
    }),
  );
}

/** @param {string | undefined} format @returns {"webp" | "avif" | "jpeg" | "png"} */
function normaliseFormat(format) {
  if (format === "jpeg" || format === "png" || format === "webp" || format === "avif") return format;
  return "webp";
}

/**
 * Re-encode to H.264 MP4 (web-safe, streams before fully loaded), or copy if disabled.
 * @param {Buffer} input
 * @param {AssetOverride} opts
 * @param {string} srcFile
 * @returns {Promise<Output[]>}
 */
async function processVideo(input, opts, srcFile) {
  if (opts.enabled === false) return [{ suffix: "", ext: path.extname(srcFile).slice(1), data: input }];
  if (!ffmpegPath) throw new Error("ffmpeg-static has no binary for this platform; set assets.video.enabled = false");

  const tmp = path.join(os.tmpdir(), `site-kit-${process.pid}-${Date.now()}.mp4`);
  const args = [
    "-y", "-hide_banner", "-loglevel", "error",
    "-i", srcFile,
    "-map", "0:v:0",
    ...(opts.audio ? ["-map", "0:a?", "-c:a", "aac", "-b:a", "96k"] : ["-an"]),
    "-c:v", "libx264",
    "-preset", opts.preset || "slow",
    "-crf", String(opts.crf ?? 30),
    "-vf", `scale='min(${opts.maxWidth || 1280},iw)':-2`,
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    tmp,
  ];
  try {
    await run(ffmpegPath, args);
    return [{ suffix: "", ext: "mp4", data: await fs.readFile(tmp) }];
  } finally {
    await fs.rm(tmp, { force: true });
  }
}

/** @param {string} cmd @param {string[]} args */
function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(undefined) : reject(new Error(`${path.basename(cmd)} exited with ${code}: ${stderr.trim()}`))));
  });
}
