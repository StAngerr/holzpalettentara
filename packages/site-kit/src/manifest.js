// @ts-check
import fs from "node:fs/promises";
import { writeFile } from "./util.js";

/** @typedef {import("./types.js").ManifestEntry} ManifestEntry */

/**
 * Maps logical asset names ("truck_epal.jpg", "fonts/x.woff2", "main.css") to the
 * hashed files the build produced. Steps register entries; templates and CSS
 * look them up, which also marks them as used (for pruning).
 */
export class Manifest {
  constructor() {
    /** @type {Map<string, ManifestEntry>} */
    this.entries = new Map();
    /** @type {Set<string>} */
    this.used = new Set();
  }

  /** @param {string} name @param {ManifestEntry} entry */
  set(name, entry) {
    this.entries.set(name, entry);
  }

  /** @param {string} name */
  has(name) {
    return this.entries.has(name);
  }

  /**
   * Look up an entry and mark it as used. Throws with a helpful message if missing.
   * @param {string} name
   * @returns {ManifestEntry}
   */
  use(name) {
    const entry = this.entries.get(name);
    if (!entry) {
      const known = [...this.entries.keys()].sort().join(", ");
      throw new Error(`Unknown asset "${name}". Known assets: ${known || "(none)"}`);
    }
    this.used.add(name);
    return entry;
  }

  /** Every output file of every entry, relative to the output dir. */
  allFiles() {
    return [...this.entries.values()].flatMap(filesOf);
  }

  /** Output files of entries that were looked up via use(). */
  usedFiles() {
    return [...this.used].flatMap((name) => filesOf(/** @type {ManifestEntry} */ (this.entries.get(name))));
  }

  /** @param {string} file */
  async save(file) {
    await writeFile(file, JSON.stringify(Object.fromEntries(this.entries), null, 2));
  }

  /** @param {string} file */
  async load(file) {
    const data = JSON.parse(await fs.readFile(file, "utf8"));
    for (const [name, entry] of Object.entries(data)) this.entries.set(name, entry);
  }
}

/** @param {ManifestEntry} entry */
function filesOf(entry) {
  return [entry.file, ...(entry.variants || []).map((v) => v.file)].filter((f, i, all) => all.indexOf(f) === i);
}
