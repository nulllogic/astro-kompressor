import {readFile} from "node:fs/promises";
import {optimize} from "svgo";

import type {SvgOptions} from "./types.js";
import {walkDir, writeFileAtomic} from "./utils.js";

/**
 * SVGO's preset-default, without `inlineStyles`: it moves <style> rules into
 * attributes and drops the rules it can't inline, such as
 * `@media (prefers-color-scheme: dark)` in self-adaptive favicons.
 */
export const DEFAULT_SVGO_PLUGINS: NonNullable<SvgOptions["plugins"]> = [
  {name: "preset-default", params: {overrides: {inlineStyles: false}}},
];

export interface SvgResult {
  file: string;
  before: number;
  after: number;
}

/**
 * Optimizes every `.svg` file under the given folders with SVGO.
 * A file is only rewritten when SVGO makes it smaller.
 */
export async function optimizeSvgFiles(dirs: string[], options: SvgOptions): Promise<{ results: SvgResult[]; errors: { file: string; error: unknown }[] }> {
  const results: SvgResult[] = [];
  const errors: { file: string; error: unknown }[] = [];

  for (const dir of dirs) {
    for (const file of await walkDir(dir)) {
      if (!file.toLowerCase().endsWith(".svg")) continue;
      try {
        const input = await readFile(file, "utf8");
        const {data} = optimize(input, {multipass: true, plugins: DEFAULT_SVGO_PLUGINS, ...options, path: file});
        const before = Buffer.byteLength(input);
        const after = Buffer.byteLength(data);
        if (after < before) await writeFileAtomic(file, data);
        results.push({file, before, after: Math.min(before, after)});
      } catch (error) {
        errors.push({file, error});
      }
    }
  }
  return {results, errors};
}
