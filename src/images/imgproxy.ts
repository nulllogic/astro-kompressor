import {createHmac} from "node:crypto";
import type {ImageTransform} from "astro";

const QUALITY_PRESETS: Record<string, number> = {low: 25, mid: 50, high: 80, max: 100};

// Astro `fit` → imgproxy resizing type
const RESIZING_TYPES: Record<string, string> = {
  cover: "fill",
  contain: "fit",
  fill: "force",
  inside: "fit",
  outside: "fill",
  "scale-down": "fit",
};

// Astro `position` → imgproxy gravity
const GRAVITY: Record<string, string> = {
  center: "ce", centre: "ce",
  top: "no", bottom: "so", left: "we", right: "ea",
  "top left": "nowe", "left top": "nowe",
  "top right": "noea", "right top": "noea",
  "bottom left": "sowe", "left bottom": "sowe",
  "bottom right": "soea", "right bottom": "soea",
};

/**
 * imgproxy processing options for an Astro transform, e.g.
 * `rs:fill:640:360:0/q:80/f:webp`. Never enlarges images.
 */
export function processingOptions(options: ImageTransform, format: string, defaultQuality?: number): string {
  const parts: string[] = [];

  const type = (options.fit && RESIZING_TYPES[options.fit]) || "fill";
  parts.push(`rs:${type}:${options.width ?? 0}:${options.height ?? 0}:0`);

  const position = typeof options.position === "string" ? options.position.trim().toLowerCase() : undefined;
  const gravity = position ? GRAVITY[position.replace(/\s+/g, " ")] : undefined;
  if (gravity && gravity !== "ce") parts.push(`g:${gravity}`);

  const quality = typeof options.quality === "string"
    ? QUALITY_PRESETS[options.quality] ?? Number.parseInt(options.quality)
    : options.quality ?? defaultQuality;
  if (quality && Number.isFinite(quality)) parts.push(`q:${Math.round(quality)}`);

  const background = typeof options.background === "string" ? options.background.replace(/^#/, "") : undefined;
  if (background && /^[0-9a-f]{3,8}$/i.test(background)) parts.push(`bg:${background}`);

  parts.push(`f:${format === "jpg" ? "jpeg" : format}`);
  return parts.join("/");
}

/**
 * Full imgproxy path: `/<signature>/<processing>/<base64 source>`.
 * The source URL is base64url-encoded, so any file name works without escaping.
 */
export function imgproxyPath(processing: string, sourceUrl: string, key?: string, salt?: string): string {
  const path = `/${processing}/${Buffer.from(sourceUrl).toString("base64url")}`;
  return `/${sign(path, key, salt)}${path}`;
}

function sign(path: string, key?: string, salt?: string): string {
  if (!key || !salt) return "insecure";
  return createHmac("sha256", Buffer.from(key, "hex"))
    .update(Buffer.from(salt, "hex"))
    .update(path)
    .digest("base64url");
}
