import {readdir, rename, writeFile, mkdir} from "node:fs/promises";
import {dirname, join} from "node:path";

/** Recursively lists the files of a directory (absolute paths). */
export async function walkDir(dir: string): Promise<string[]> {
  const entries = await readdir(dir, {withFileTypes: true}).catch(() => []);
  const files = await Promise.all(entries.map((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) return walkDir(fullPath);
    return entry.isFile() ? [fullPath] : [];
  }));
  return files.flat();
}

/** Writes through a temp file, so an interrupted build never leaves a half-written file. */
export async function writeFileAtomic(file: string, data: Uint8Array | string): Promise<void> {
  await mkdir(dirname(file), {recursive: true});
  const temp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(temp, data);
  await rename(temp, file);
}

/** Runs async tasks with at most `limit` of them at once. */
export function createLimiter(limit: number) {
  let active = 0;
  const queue: (() => void)[] = [];

  return async function run<T>(task: () => Promise<T>): Promise<T> {
    if (active >= limit) {
      // Wait for a running task to hand over its slot
      await new Promise<void>((resolve) => queue.push(resolve));
    } else {
      active++;
    }
    try {
      return await task();
    } finally {
      const next = queue.shift();
      if (next) next();
      else active--;
    }
  };
}

/** Formats a byte count as B / KB / MB. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Size change as a signed percentage, e.g. "−34.2%" (smaller) or "+5.0%" (larger). */
export function sizeChange(original: number, optimized: number): string {
  if (original === 0) return "0%";
  const pct = ((optimized - original) / original) * 100;
  return `${pct < 0 ? "−" : "+"}${Math.abs(pct).toFixed(1)}%`;
}

/** Savings as a percentage string, e.g. "34.2%". */
export function savingsPct(original: number, optimized: number): string {
  if (original === 0) return "0%";
  return `${(((original - optimized) / original) * 100).toFixed(1)}%`;
}
