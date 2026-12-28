/**
 * Build report of the rendered image variants.
 *
 * The image service may run in worker threads (`experimental.parallelPrerender`)
 * or another process, so results go through a file: one JSON line per variant,
 * appended by the service and read by the integration in `astro:build:done`.
 */
import {appendFile, mkdir, readFile, rm} from "node:fs/promises";
import path from "node:path";

import type {AstroIntegrationLogger} from "astro";

import type {LoggingMode} from "../types.js";
import {formatBytes, savingsPct, sizeChange} from "../utils.js";

export interface VariantEntry {
  /** Source file, relative to the project root */
  source: string;
  /** Variant path, relative to `cdn.outDir` */
  target: string;
  /** Size of the source file */
  before: number;
  /** Size of the variant */
  after: number;
  /** The variant already existed in `cdn.outDir` and was not rendered again */
  reused: boolean;
}

export async function resetReport(file: string): Promise<void> {
  await rm(file, {force: true});
  await mkdir(path.dirname(file), {recursive: true});
}

export async function recordVariant(file: string, entry: VariantEntry): Promise<void> {
  await appendFile(file, JSON.stringify(entry) + "\n");
}

/** Reads and removes the report. Duplicates (same target from several workers) are merged. */
export async function takeReport(file: string): Promise<VariantEntry[]> {
  const text = await readFile(file, "utf8").catch(() => "");
  await rm(file, {force: true});

  const byTarget = new Map<string, VariantEntry>();
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line) as VariantEntry;
      const previous = byTarget.get(entry.target);
      // A variant rendered by one worker and found by another counts as rendered
      if (!previous || (previous.reused && !entry.reused)) byTarget.set(entry.target, entry);
    } catch {
      // A line cut off by an interrupted write: skip it
    }
  }
  return [...byTarget.values()];
}

export function logReport(logger: AstroIntegrationLogger, entries: VariantEntry[], mode: Exclude<LoggingMode, false>): void {
  if (entries.length === 0) return;

  const bySource = new Map<string, VariantEntry[]>();
  for (const entry of entries) {
    const list = bySource.get(entry.source) ?? [];
    list.push(entry);
    bySource.set(entry.source, list);
  }

  // Every variant against its own original: how much smaller a served image is on average
  const reused = entries.filter((e) => e.reused).length;
  const originals = [...bySource.values()].reduce((sum, variants) => sum + variants[0].before, 0);
  const variantsTotal = entries.reduce((sum, e) => sum + e.after, 0);
  const servedBefore = entries.reduce((sum, e) => sum + e.before, 0);
  logger.info(
    `images: ${bySource.size} image(s) (${formatBytes(originals)}) → ${entries.length} variant(s) (${formatBytes(variantsTotal)}), ` +
    `${entries.length - reused} rendered, ${reused} reused; variants are ${savingsPct(servedBefore, variantsTotal)} smaller than their originals`,
  );

  if (mode !== true) return;

  const byName = (a: string, b: string) => a.localeCompare(b, "en", {numeric: true});
  const width = Math.max(...entries.map((e) => e.target.length));
  const sizeWidth = Math.max(...entries.map((e) => formatBytes(e.after).length));
  for (const [source, variants] of [...bySource].sort(([a], [b]) => byName(a, b))) {
    logger.info(`  ${source} (${formatBytes(variants[0].before)})`);
    for (const v of variants.sort((a, b) => byName(a.target, b.target))) {
      const line = `    ▶ ${v.target.padEnd(width)}  ${formatBytes(v.after).padStart(sizeWidth)}  ${sizeChange(v.before, v.after).padStart(7)}`;
      logger.info(v.reused ? `${line}  (reused)` : line);
    }
  }
}
