/** The JSON report of a build, made for AI assistants, scripts and CI. */
import {readFile} from "node:fs/promises";

import type {VariantEntry} from "../images/report.js";
import type {SvgResult} from "../svg.js";
import {PRESENTATION_GUIDE} from "./guide.js";

export interface Savings {
  beforeBytes: number;
  afterBytes: number;
  savedBytes: number;
  /** 0–100, one decimal; negative when the result is larger */
  savedPercent: number;
}

export interface KompressorReport {
  /** Raised when a field changes its meaning or is removed */
  schemaVersion: 1;
  generator: { name: string; version: string };
  generatedAt: string;
  /** How an AI assistant should present this report */
  presentation: string[];
  /** null when SVG optimization is off */
  svg: (Savings & {
    fileCount: number;
    /** Files SVGO made smaller */
    optimizedCount: number;
    /** Largest saving first */
    files: (Savings & { file: string })[];
    skipped: { file: string; error: string }[];
  }) | null;
  /** null when image optimization is off */
  images: (Savings & {
    sourceCount: number;
    variantCount: number;
    /** Variants kept from an earlier build */
    reusedCount: number;
    removedOriginals: string[];
    /** Largest saving first; `before` is the original of the variant */
    variants: (Savings & { source: string; file: string; reused: boolean })[];
  }) | null;
}

export interface ReportInput {
  svg?: { results: SvgResult[]; errors: { file: string; error: string }[] };
  images?: { entries: VariantEntry[]; removed: string[] };
}

export async function buildReport({svg, images}: ReportInput): Promise<KompressorReport> {
  const {name, version} = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8")) as { name: string; version: string };

  return {
    schemaVersion: 1,
    generator: {name, version},
    generatedAt: new Date().toISOString(),
    presentation: PRESENTATION_GUIDE,
    svg: svg ? {
      ...total(svg.results),
      fileCount: svg.results.length,
      optimizedCount: svg.results.filter((r) => r.after < r.before).length,
      files: svg.results.map((r) => ({file: r.file, ...savings(r.before, r.after)})).sort(bySaved),
      skipped: svg.errors,
    } : null,
    images: images ? {
      ...total(images.entries),
      sourceCount: new Set(images.entries.map((e) => e.source)).size,
      variantCount: images.entries.length,
      reusedCount: images.entries.filter((e) => e.reused).length,
      removedOriginals: images.removed,
      variants: images.entries.map((e) => ({source: e.source, file: e.target, reused: e.reused, ...savings(e.before, e.after)})).sort(bySaved),
    } : null,
  };
}

function savings(before: number, after: number): Savings {
  return {
    beforeBytes: before,
    afterBytes: after,
    savedBytes: before - after,
    savedPercent: before === 0 ? 0 : Math.round(((before - after) / before) * 1000) / 10,
  };
}

function total(items: { before: number; after: number }[]): Savings {
  return savings(items.reduce((sum, i) => sum + i.before, 0), items.reduce((sum, i) => sum + i.after, 0));
}

function bySaved(a: Savings, b: Savings) {
  return b.savedBytes - a.savedBytes;
}
