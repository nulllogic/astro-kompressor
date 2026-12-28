/**
 * Astro image service backed by imgproxy.
 *
 * - `astro dev`: `src`/`srcset` point at imgproxy (`imgproxy.publicUrl`), which
 *   resizes and converts on request.
 * - `astro build`: every variant is rendered by imgproxy once, written to `cdn.outDir`
 *   under the folders of its source file, and linked from `cdn.url`:
 *
 *     src/content/blog/post/cover.jpg → https://cdn.example.com/blog/post/cover-640x360.1a2b3c4d.webp
 *
 *   The hash covers the source bytes and the processing options: a changed image
 *   gets a new name, so the CDN can cache the files forever. Files that already
 *   exist in `cdn.outDir` are reused.
 *
 * Layouts, `widths`, `densities`, `sizes` and the <Picture> formats are handled by
 * Astro's base service; only the URLs come from here.
 */
import {createHash} from "node:crypto";
import {readFile, stat} from "node:fs/promises";
import path from "node:path";

import type {AstroConfig, ExternalImageService, ImageTransform} from "astro";
import {baseService} from "astro/assets";

import type {ImageServiceConfig} from "../types.js";
import {createLimiter, writeFileAtomic} from "../utils.js";
import {imgproxyPath, processingOptions} from "./imgproxy.js";
import {recordVariant} from "./report.js";

type ImageConfig = AstroConfig["image"] & { service: { config: ImageServiceConfig } };

interface SourceInfo {
  hash: string;
  size: number;
}

// Shared by all pages of a build: one render per variant, one read per source
const variants = new Map<string, Promise<void>>();
const sources = new Map<string, Promise<SourceInfo>>();
let limit: ReturnType<typeof createLimiter> | undefined;

const service: ExternalImageService<ImageServiceConfig> = {
  ...baseService,

  async getURL(options: ImageTransform, imageConfig) {
    const config = (imageConfig as ImageConfig).service.config;
    const src = options.src;

    // Remote URLs and /public paths are used as they are
    if (typeof src === "string") return src;

    // Only ESM-imported images carry the path of the original file
    const fsPath = (src as { fsPath?: string }).fsPath;
    if (!fsPath) return src.src;

    const source = toPosix(path.relative(config.root, fsPath));
    const format = options.format ?? src.format;
    const isBuild = config.command === "build";

    // SVG is vector: served as is (SVGO optimizes it after the build)
    if (format === "svg") {
      if (!isBuild) return src.src;
      const target = cdnPath(config, source, "", "svg", shortHash((await readSource(fsPath)).hash));
      await once(target, () => copyOriginal(config, fsPath, target));
      return joinUrl(config.cdn.url, target);
    }

    const processing = processingOptions(options, format, config.quality);
    const urlPath = imgproxyPath(processing, config.imgproxy.source + source, config.imgproxy.key, config.imgproxy.salt);

    if (!isBuild) return trimSlash(config.imgproxy.publicUrl) + urlPath;

    const size = options.height ? `${options.width}x${options.height}` : `${options.width}w`;
    const original = await readSource(fsPath);
    const target = cdnPath(config, source, `-${size}`, format, shortHash(original.hash + processing));
    await once(target, () => render(config, urlPath, target, source, original.size));
    return joinUrl(config.cdn.url, target);
  },
};

export default service;

/** blog/post/cover.jpg + "-640x360" → blog/post/cover-640x360.<hash>.webp */
function cdnPath(config: ImageServiceConfig, source: string, suffix: string, format: string, hash: string) {
  let relative = source;
  for (const prefix of config.stripPrefixes) {
    if (relative.startsWith(prefix)) {
      relative = relative.slice(prefix.length);
      break;
    }
  }
  const {dir, name} = path.posix.parse(relative);
  return path.posix.join(dir, `${name}${suffix}.${hash}.${format}`);
}

async function render(config: ImageServiceConfig, urlPath: string, target: string, source: string, sourceSize: number) {
  const file = path.join(config.cdn.outDir, target);
  const report = (after: number, reused: boolean) =>
    config.reportFile ? recordVariant(config.reportFile, {source, target, before: sourceSize, after, reused}) : undefined;

  const existing = await fileSize(file);
  if (existing !== undefined) return report(existing, true);

  limit ??= createLimiter(config.imgproxy.concurrency);
  const size = await limit(async () => {
    const url = trimSlash(config.imgproxy.url) + urlPath;
    let response: Response;
    try {
      response = await fetch(url);
    } catch (error) {
      throw new Error(`[astro-kompressor] imgproxy is not reachable at ${config.imgproxy.url}: ${String(error)}`);
    }
    if (!response.ok) {
      throw new Error(`[astro-kompressor] imgproxy ${response.status} for ${target}: ${await response.text()}`);
    }
    const data = new Uint8Array(await response.arrayBuffer());
    await writeFileAtomic(file, data);
    return data.byteLength;
  });
  await report(size, false);
}

async function copyOriginal(config: ImageServiceConfig, fsPath: string, target: string) {
  const file = path.join(config.cdn.outDir, target);
  if (await fileSize(file) !== undefined) return;
  await writeFileAtomic(file, await readFile(fsPath));
}

function once(key: string, task: () => Promise<void>) {
  let promise = variants.get(key);
  if (!promise) {
    promise = task();
    variants.set(key, promise);
  }
  return promise;
}

function readSource(fsPath: string) {
  let promise = sources.get(fsPath);
  if (!promise) {
    promise = readFile(fsPath).then((data) => ({hash: createHash("sha256").update(data).digest("hex"), size: data.byteLength}));
    sources.set(fsPath, promise);
  }
  return promise;
}

function shortHash(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 8);
}

/** Size of a file, or undefined when it does not exist */
function fileSize(file: string) {
  return stat(file).then((s) => s.size, () => undefined);
}

function joinUrl(base: string, target: string) {
  return `${trimSlash(base)}/${target.split("/").map(encodeURIComponent).join("/")}`;
}

function trimSlash(url: string) {
  return url.replace(/\/+$/, "");
}

function toPosix(value: string) {
  return value.split(path.sep).join("/");
}
