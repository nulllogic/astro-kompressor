import {readdir, readFile, unlink} from "node:fs/promises";
import path from "node:path";

import {walkDir} from "../utils.js";

const IMAGE = /\.(avif|gif|jpe?g|png|svg|tiff?|webp)$/i;
const TEXT = /\.(html?|xml|css|js|mjs|json|webmanifest|txt)$/i;

/**
 * Deletes images in `assetsDir` that no text file of the build mentions.
 * Returns the names of the deleted files.
 */
export async function pruneOriginals(outDir: string, assetsDir: string): Promise<{ removed: string[]; kept: number }> {
  const images = (await readdir(assetsDir).catch(() => [] as string[])).filter((name) => IMAGE.test(name));
  if (images.length === 0) return {removed: [], kept: 0};

  const texts = (await walkDir(outDir)).filter((file) => TEXT.test(file));
  const referenced = new Set<string>();
  for (const file of texts) {
    const content = await readFile(file, "utf8");
    for (const name of images) {
      if (!referenced.has(name) && content.includes(name)) referenced.add(name);
    }
  }

  const removed = images.filter((name) => !referenced.has(name));
  await Promise.all(removed.map((name) => unlink(path.join(assetsDir, name))));
  return {removed, kept: images.length - removed.length};
}
