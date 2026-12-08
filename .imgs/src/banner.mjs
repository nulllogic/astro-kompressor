// Generates the README header for light and dark color schemes.
//   node .imgs/src/banner.mjs
// Writes .imgs/header_light.png and .imgs/header_dark.png (2x, 2560×1280)
// PNGs need sharp; point SHARP at another install if the local one is built
// for a different platform (e.g. node_modules installed in Docker):
//   SHARP=/path/to/node_modules/sharp/lib/index.js node .imgs/src/banner.mjs
import {fileURLToPath} from "node:url";

const {default: sharp} = await import(process.env.SHARP ?? "sharp");

const OUT = fileURLToPath(new URL("..", import.meta.url));
const W = 1280;
const H = 640;
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "Menlo, 'SF Mono', Consolas, monospace";

const themes = {
  light: {
    bg1: "#FBFAFF", bg2: "#EEEBFA", glow: "#FFB38A", glowOpacity: 0.35,
    glow2: "#B9A6FF", dot: "#7B5CFF", dotOpacity: 0.16,
    text: "#17141F", muted: "#5E5873", card: "#FFFFFF", cardStroke: "#E2DDF2",
    pill: "#FFFFFF", photoSky1: "#FFD3B0", photoSky2: "#F6A6C8",
    hill1: "#7B5CFF", hill2: "#C25BD8", sun: "#FFF3E0", shadow: "#3B2A73", shadowOpacity: 0.12,
  },
  dark: {
    bg1: "#0E0C17", bg2: "#17122A", glow: "#FF6A2B", glowOpacity: 0.22,
    glow2: "#7B5CFF", dot: "#B9A6FF", dotOpacity: 0.14,
    text: "#F4F1FF", muted: "#A79FC2", card: "#1D1830", cardStroke: "#2F2849",
    pill: "#1D1830", photoSky1: "#3A2560", photoSky2: "#B2456E",
    hill1: "#7B5CFF", hill2: "#E2366F", sun: "#FFC48A", shadow: "#000000", shadowOpacity: 0.45,
  },
};

const features = [
  "Images resized by imgproxy",
  "CDN-ready, source folder structure",
  "Content-hashed, immutable files",
  "Incremental: unchanged images reused",
  "SVG optimization with SVGO",
];

// Small landscape "photo" used inside the image cards
function photo(t, x, y, w, h, r, id) {
  return `
  <clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
  <g clip-path="url(#${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#sky)"/>
    <circle cx="${x + w * 0.7}" cy="${y + h * 0.34}" r="${h * 0.13}" fill="${t.sun}"/>
    <path d="M${x} ${y + h * 0.78} L${x + w * 0.3} ${y + h * 0.45} L${x + w * 0.52} ${y + h * 0.7} L${x + w * 0.7} ${y + h * 0.55} L${x + w} ${y + h * 0.85} V${y + h} H${x} Z" fill="${t.hill2}" opacity="0.85"/>
    <path d="M${x} ${y + h * 0.9} L${x + w * 0.4} ${y + h * 0.62} L${x + w * 0.75} ${y + h * 0.88} L${x + w} ${y + h * 0.74} V${y + h} H${x} Z" fill="${t.hill1}"/>
  </g>`;
}

function card(t, x, y, w, h, label, meta, id, photoH) {
  return `
  <g filter="url(#shadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${t.card}" stroke="${t.cardStroke}"/>
  </g>
  ${photo(t, x + 8, y + 8, w - 16, photoH, 9, id)}
  <text x="${x + 14}" y="${y + photoH + 34}" font-family="${MONO}" font-size="${w > 250 ? 17 : 14}" font-weight="600" fill="${t.text}">${label}</text>
  <text x="${x + 14}" y="${y + photoH + (w > 250 ? 58 : 54)}" font-family="${MONO}" font-size="${w > 250 ? 15 : 13}" fill="${t.muted}">${meta}</text>`;
}

function banner(t) {
  const checks = features.map((f, i) => {
    const y = 318 + i * 44;
    return `
    <circle cx="86" cy="${y - 8}" r="12" fill="url(#brand)"/>
    <path d="M80 ${y - 8} l4.5 4.5 l8 -9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="112" y="${y}" font-family="${SANS}" font-size="23" fill="${t.text}">${f}</text>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.bg1}"/><stop offset="1" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="brand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FF7A18"/><stop offset="0.5" stop-color="#E2366F"/><stop offset="1" stop-color="#7B5CFF"/>
    </linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${t.photoSky1}"/><stop offset="1" stop-color="${t.photoSky2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${t.glow}" stop-opacity="${t.glowOpacity}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${t.glow2}" stop-opacity="${t.glowOpacity}"/><stop offset="1" stop-color="${t.glow2}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="2" fill="${t.dot}" fill-opacity="${t.dotOpacity}"/>
    </pattern>
    <linearGradient id="dotfade" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="dotmask"><rect width="${W}" height="${H}" fill="url(#dotfade)"/></mask>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="${t.shadow}" flood-opacity="${t.shadowOpacity}"/>
    </filter>
    <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0 L10 5 L0 10 z" fill="#E2366F"/>
    </marker>
  </defs>

  <!-- background -->
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="1010" cy="300" r="380" fill="url(#glow)"/>
  <circle cx="120" cy="620" r="300" fill="url(#glow2)"/>
  <rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#dotmask)"/>
  <rect width="${W}" height="6" fill="url(#brand)"/>
  <rect y="${H - 6}" width="${W}" height="6" fill="url(#brand)"/>

  <!-- logo mark: an image squeezed by two arrows -->
  <rect x="72" y="72" width="76" height="76" rx="20" fill="url(#brand)"/>
  <rect x="97" y="98" width="26" height="24" rx="4" fill="none" stroke="#fff" stroke-width="3.4"/>
  <path d="M80 110 h11 m-5 -5 l5 5 l-5 5 M140 110 h-11 m5 -5 l-5 5 l5 5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- title -->
  <text x="168" y="124" font-family="${SANS}" font-size="56" font-weight="300" fill="${t.text}" letter-spacing="-1">astro-<tspan font-weight="700" fill="url(#brand)">kompressor</tspan></text>
  <text x="74" y="212" font-family="${SANS}" font-size="30" font-weight="600" fill="${t.text}">Smaller images. Faster Astro builds.</text>
  <text x="74" y="250" font-family="${SANS}" font-size="21" fill="${t.muted}">An Astro integration powered by imgproxy and SVGO</text>

  ${checks}

  <!-- illustration: one big original becomes small, CDN-ready variants -->
  ${card(t, 690, 120, 300, 272, "cover.jpg", "4032×3024 · 3.8 MB", "p0", 200)}

  <path d="M1000 264 C 1030 264, 1030 160, 1056 160" fill="none" stroke="#E2366F" stroke-width="2.5" stroke-dasharray="6 6" marker-end="url(#arrow)"/>
  <path d="M1000 264 C 1030 264, 1030 300, 1056 300" fill="none" stroke="#E2366F" stroke-width="2.5" stroke-dasharray="6 6" marker-end="url(#arrow)"/>
  <path d="M1000 264 C 1030 264, 1030 434, 1056 434" fill="none" stroke="#E2366F" stroke-width="2.5" stroke-dasharray="6 6" marker-end="url(#arrow)"/>

  ${card(t, 1064, 84, 152, 132, "1280w.avif", "86 KB", "p1", 66)}
  ${card(t, 1064, 236, 152, 128, "960w.webp", "64 KB", "p2", 62)}
  ${card(t, 1064, 384, 152, 124, "640w.webp", "38 KB", "p3", 58)}

  <!-- imgproxy tag on the arrows -->
  <rect x="704" y="430" width="272" height="72" rx="14" fill="${t.pill}" stroke="${t.cardStroke}"/>
  <text x="724" y="480" font-family="${SANS}" font-size="30" font-weight="700" fill="url(#brand)">−99%</text>
  <text x="824" y="466" font-family="${MONO}" font-size="13" fill="${t.muted}">3.8 MB → 38 KB</text>
  <text x="824" y="486" font-family="${MONO}" font-size="13" fill="${t.muted}">rendered by imgproxy</text>

  <!-- install pill -->
  <rect x="704" y="530" width="512" height="52" rx="26" fill="${t.pill}" stroke="${t.cardStroke}"/>
  <text x="732" y="563" font-family="${MONO}" font-size="19" fill="${t.muted}">$ <tspan fill="${t.text}">npm i @nulllogic/astro-kompressor</tspan></text>
</svg>
`;
}

for (const [name, t] of Object.entries(themes)) {
  const svg = banner(t);
  await sharp(Buffer.from(svg), {density: 144})
    .png({compressionLevel: 9, palette: true, quality: 95, effort: 10, dither: 0.6})
    .toFile(`${OUT}header_${name}.png`);
  console.log(`header_${name}.png`);
}
