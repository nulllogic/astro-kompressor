import type {AstroIntegration} from "astro";
import path from "node:path";
import {fileURLToPath} from "node:url";

import {pruneOriginals} from "./images/prune.js";
import {optimizeSvgFiles} from "./svg.js";
import type {ImageServiceConfig, KompressorOptions, SvgOptions} from "./types.js";
import {formatBytes, savingsPct} from "./utils.js";

export type {CdnOptions, ImagesOptions, ImgproxyOptions, KompressorOptions, SvgOptions} from "./types.js";

const DEFAULT_STRIP_PREFIXES = ["src/content/", "src/assets/", "src/", "public/"];

export default function kompressor(options: KompressorOptions = {}): AstroIntegration {
  const images = options.images || undefined;
  const svg: SvgOptions | undefined = options.svg === false ? undefined : options.svg === true || options.svg === undefined ? {} : options.svg;

  let serviceConfig: ImageServiceConfig | undefined;
  let assetsDir = "_astro";

  return {
    name: "astro-kompressor",
    hooks: {
      "astro:config:setup": ({config, command, updateConfig, logger}) => {
        assetsDir = config.build.assets;
        if (!images) return;

        if (!images.imgproxy?.url) {
          throw new Error("[astro-kompressor] `images.imgproxy.url` is required");
        }

        const root = fileURLToPath(config.root);
        const outDir = fileURLToPath(config.outDir);

        serviceConfig = {
          command,
          root,
          imgproxy: {
            url: images.imgproxy.url,
            publicUrl: images.imgproxy.publicUrl ?? images.imgproxy.url,
            source: images.imgproxy.source ?? "local:///",
            key: images.imgproxy.key || undefined,
            salt: images.imgproxy.salt || undefined,
            concurrency: Math.max(1, images.imgproxy.concurrency ?? 8),
          },
          cdn: {
            url: images.cdn?.url ?? "/_images",
            outDir: path.resolve(root, images.cdn?.outDir ?? path.join(outDir, "_images")),
          },
          stripPrefixes: images.stripPrefixes ?? DEFAULT_STRIP_PREFIXES,
          quality: images.quality,
        };

        updateConfig({
          image: {
            service: {
              entrypoint: fileURLToPath(new URL("./images/service.js", import.meta.url)),
              config: serviceConfig,
            },
          },
        });

        if (command === "build") {
          logger.info(`images: imgproxy ${serviceConfig.imgproxy.url} → ${serviceConfig.cdn.outDir} (${serviceConfig.cdn.url})`);
        }
      },

      "astro:build:done": async ({dir, logger}) => {
        const outDir = fileURLToPath(dir);

        if (images && images.pruneOriginals !== false) {
          const {removed, kept} = await pruneOriginals(outDir, path.join(outDir, assetsDir));
          if (removed.length > 0 || kept > 0) {
            logger.info(`images: removed ${removed.length} unused original(s) from ${assetsDir}/, kept ${kept}`);
          }
          if (options.verbose) removed.forEach((name) => logger.info(`  - ${assetsDir}/${name}`));
        }

        if (svg) {
          const dirs = [outDir];
          const cdnOutDir = serviceConfig?.cdn.outDir;
          if (cdnOutDir && path.relative(outDir, cdnOutDir).startsWith("..")) dirs.push(cdnOutDir);

          const {results, errors} = await optimizeSvgFiles(dirs, svg);
          for (const {file, error} of errors) logger.warn(`svg: skipped ${file}: ${String(error)}`);

          if (options.verbose) {
            for (const {file, before, after} of results) {
              logger.info(`  ✓ ${file} ${formatBytes(before)} → ${formatBytes(after)} (${savingsPct(before, after)})`);
            }
          }
          if (results.length > 0) {
            const before = results.reduce((sum, r) => sum + r.before, 0);
            const after = results.reduce((sum, r) => sum + r.after, 0);
            logger.info(`svg: ${results.length} file(s) ${formatBytes(before)} → ${formatBytes(after)} (saved ${savingsPct(before, after)})`);
          }
        }
      },
    },
  };
}
