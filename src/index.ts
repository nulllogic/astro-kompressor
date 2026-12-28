import type {AstroIntegration} from "astro";
import path from "node:path";
import {fileURLToPath} from "node:url";

import {claudeIgnoresAgentsFile, updateAgentsFile} from "./ai/agents.js";
import {buildReport, type ReportInput} from "./ai/report.js";
import {pruneOriginals} from "./images/prune.js";
import {logReport, resetReport, takeReport} from "./images/report.js";
import {optimizeSvgFiles} from "./svg.js";
import type {ImageServiceConfig, KompressorOptions, LoggingMode, SvgOptions} from "./types.js";
import {formatBytes, savingsPct, sizeChange, writeFileAtomic} from "./utils.js";

export type {CdnOptions, ImagesOptions, ImgproxyOptions, KompressorOptions, LoggingMode, SvgOptions} from "./types.js";

export type {KompressorReport} from "./ai/report.js";

const DEFAULT_STRIP_PREFIXES = ["src/content/", "src/assets/", "src/", "public/"];

export default function kompressor(options: KompressorOptions = {}): AstroIntegration {
  const images = options.images || undefined;
  const svg: SvgOptions | undefined = options.svg === false ? undefined : options.svg === true || options.svg === undefined ? {} : options.svg;
  const logging: LoggingMode = options.logging ?? (options.verbose === false ? "summary" : true);

  const report = options.report !== false;

  let siteRoot = "";
  let reportPath: string | undefined;
  let serviceConfig: ImageServiceConfig | undefined;
  let assetsDir = "_astro";

  return {
    name: "astro-kompressor",
    hooks: {
      "astro:config:setup": ({config, command, updateConfig, createCodegenDir, logger}) => {
        siteRoot = fileURLToPath(config.root);
        // .astro/integrations/astro-kompressor/: outside the build output, so it is never deployed
        if (command === "build" && report) reportPath = path.join(fileURLToPath(createCodegenDir()), "report.json");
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
          reportFile: logging || report ? path.join(fileURLToPath(config.cacheDir), "astro-kompressor", "images.jsonl") : undefined,
        };

        updateConfig({
          image: {
            service: {
              entrypoint: fileURLToPath(new URL("./images/service.js", import.meta.url)),
              config: serviceConfig,
            },
          },
        });

        if (command === "build" && logging) {
          logger.info(`images: imgproxy ${serviceConfig.imgproxy.url} → ${serviceConfig.cdn.outDir} (${serviceConfig.cdn.url})`);
        }
      },

      "astro:build:start": async () => {
        // Variants of an earlier, interrupted build must not show up in this one
        if (serviceConfig?.reportFile) await resetReport(serviceConfig.reportFile);
      },

      "astro:build:done": async ({dir, logger}) => {
        const outDir = fileURLToPath(dir);
        const input: ReportInput = {};

        if (serviceConfig?.reportFile) {
          const entries = await takeReport(serviceConfig.reportFile);
          input.images = {entries, removed: []};
          if (logging) logReport(logger, entries, logging);
        }

        if (images && images.pruneOriginals !== false) {
          const {removed, kept} = await pruneOriginals(outDir, path.join(outDir, assetsDir));
          if (input.images) input.images.removed = removed.map((name) => `${assetsDir}/${name}`);
          if (logging && (removed.length > 0 || kept > 0)) {
            logger.info(`images: removed ${removed.length} unused original(s) from ${assetsDir}/, kept ${kept}`);
          }
          if (logging === true) removed.forEach((name) => logger.info(`  - ${assetsDir}/${name}`));
        }

        if (svg) {
          const dirs = [outDir];
          const cdnOutDir = serviceConfig?.cdn.outDir;
          if (cdnOutDir && path.relative(outDir, cdnOutDir).startsWith("..")) dirs.push(cdnOutDir);

          const {results, errors} = await optimizeSvgFiles(dirs, svg);
          const relative = (file: string) => toPosix(path.relative(outDir, file));
          input.svg = {
            results: results.map((r) => ({...r, file: relative(r.file)})),
            // SVGO starts its messages with the full path: keep local folders out of the report
            errors: errors.map(({file, error}) => ({file: relative(file), error: String(error).replaceAll(file, relative(file))})),
          };
          for (const {file, error} of errors) logger.warn(`svg: skipped ${file}: ${String(error)}`);

          if (logging && results.length > 0) {
            const before = results.reduce((sum, r) => sum + r.before, 0);
            const after = results.reduce((sum, r) => sum + r.after, 0);
            logger.info(`svg: ${results.length} file(s) ${formatBytes(before)} → ${formatBytes(after)} (saved ${savingsPct(before, after)})`);
          }
          if (logging === true && results.length > 0) {
            const files = results.map((r) => toPosix(path.relative(outDir, r.file)));
            const width = Math.max(...files.map((f) => f.length));
            results.forEach(({before, after}, i) => {
              logger.info(`  ▶ ${files[i].padEnd(width)}  ${formatBytes(before)} → ${formatBytes(after)}  ${sizeChange(before, after)}`);
            });
          }
        }

        if (reportPath) {
          await writeFileAtomic(reportPath, JSON.stringify(await buildReport(input), null, 2) + "\n");
          const relativePath = toPosix(path.relative(siteRoot, reportPath));
          if (logging) logger.info(`report: ${relativePath}`);

          if (options.agentsMd) {
            const result = await updateAgentsFile(siteRoot, relativePath);
            if (result === "broken-markers") {
              logger.warn("AGENTS.md: not updated, the astro-kompressor start/end markers are incomplete or repeated");
            } else {
              if (logging && result !== "unchanged") logger.info(`AGENTS.md: ${result}`);
              if (await claudeIgnoresAgentsFile(siteRoot)) {
                logger.warn("AGENTS.md: Claude Code may skip it, because this folder has a CLAUDE.md. Add the line `@AGENTS.md` to CLAUDE.md");
              }
            }
          }
        }
      },
    },
  };
}

function toPosix(value: string) {
  return value.split(path.sep).join("/");
}
