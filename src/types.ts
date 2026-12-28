import type {Config as SvgoConfig} from "svgo";

export interface KompressorOptions {
  /**
   * Image optimization with imgproxy, through Astro's image service
   * (`<Image>`, `<Picture>`, `getImage()`). Leave it out to keep Astro's default service.
   */
  images?: ImagesOptions | false;

  /**
   * Optimize the SVG files of the build with SVGO.
   * `true` uses SVGO's `preset-default` without `inlineStyles` (it would drop
   * `@media` rules, e.g. `prefers-color-scheme` in favicons).
   * Pass an SVGO config to choose the plugins yourself.
   * @default true
   */
  svg?: SvgOptions | boolean;

  /**
   * What to log after the build:
   * - `true`: every processed file (image variants with their source, SVG files,
   *   pruned originals) with the size before and after, plus the totals
   * - `"summary"`: only the totals
   * - `false`: nothing (warnings are still shown)
   * @default true
   */
  logging?: LoggingMode;

  /**
   * Write a JSON report of the build to `.astro/integrations/astro-kompressor/report.json`:
   * every SVG file and image variant with its size before and after, plus the totals.
   * It is outside the build output, so it is not deployed.
   * @default true
   */
  report?: boolean;

  /**
   * Add instructions for AI assistants (Claude, Codex, Cursor, …) to the `AGENTS.md` in
   * the project root, so they can find and present the report. Only the block between
   * the astro-kompressor markers is written, the rest of the file is kept. Needs `report`.
   * @default false
   */
  agentsMd?: boolean;

  /**
   * @deprecated Use `logging`: `verbose: true` is `logging: true`, `verbose: false` is `logging: "summary"`.
   */
  verbose?: boolean;
}

export type LoggingMode = boolean | "summary";

export interface ImagesOptions {
  imgproxy: ImgproxyOptions;

  /**
   * Where the built image variants go.
   * Variants keep the folders of their source file:
   *   src/content/blog/post/cover.jpg → <cdn.url>/blog/post/cover-640x360.1a2b3c4d.webp
   */
  cdn?: CdnOptions;

  /**
   * Path prefixes removed from the source path to build the CDN path.
   * The first one that matches is removed.
   * @default ["src/content/", "src/assets/", "src/", "public/"]
   */
  stripPrefixes?: string[];

  /**
   * Default quality (1–100) when an image has no `quality` prop.
   * Unset: imgproxy's own default (IMGPROXY_QUALITY, IMGPROXY_FORMAT_QUALITY).
   */
  quality?: number;

  /**
   * Delete original images from the assets folder (`_astro/`) when nothing in the
   * build links to them. Vite copies every imported image there, but only the
   * resized variants are used. Images used directly (e.g. `image.src` in og:image) are kept.
   * @default true
   */
  pruneOriginals?: boolean;
}

export interface ImgproxyOptions {
  /**
   * imgproxy URL used by the build to render the variants.
   * @example "http://imgproxy:8080"
   */
  url: string;

  /**
   * imgproxy URL the browser loads images from in `astro dev`.
   * @default `url`
   * @example "http://localhost:8080"
   */
  publicUrl?: string;

  /**
   * How imgproxy reaches the original files: this prefix + the file path from the
   * project root (e.g. `src/content/blog/post/cover.jpg`).
   * - `local:///` with IMGPROXY_LOCAL_FILESYSTEM_ROOT set to the project root
   * - `s3://bucket/`, `http://host/`… for other imgproxy sources
   * @default "local:///"
   */
  source?: string;

  /**
   * Hex-encoded key and salt to sign URLs (IMGPROXY_KEY / IMGPROXY_SALT).
   * Without them URLs are unsigned (`/insecure/…`): keep imgproxy private then.
   */
  key?: string;
  salt?: string;

  /**
   * Upper limit for parallel requests to imgproxy during the build.
   * @default 8
   */
  concurrency?: number;
}

export interface CdnOptions {
  /**
   * Public base URL of the variants.
   * @default "/_images" (served by the site itself)
   * @example "https://cdn.example.com"
   */
  url?: string;

  /**
   * Folder the build writes the variants to, relative to the project root.
   * Upload it to the CDN after the build. Existing files are reused, so keep the
   * folder between builds to skip rendering unchanged images.
   * @default "<outDir>/_images"
   */
  outDir?: string;
}

export type SvgOptions = Omit<SvgoConfig, "path">;

/** Options handed to the image service (must survive JSON serialization) */
export interface ImageServiceConfig {
  command: "dev" | "build" | "preview" | "sync";
  root: string;
  imgproxy: Required<Pick<ImgproxyOptions, "url" | "publicUrl" | "source" | "concurrency">> &
    Pick<ImgproxyOptions, "key" | "salt">;
  cdn: Required<CdnOptions>;
  stripPrefixes: string[];
  quality?: number;
  /** File the service appends rendered variants to (see images/report.ts); unset when logging and the report are off */
  reportFile?: string;
}
