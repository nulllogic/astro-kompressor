<a id="readme-top"></a>

<p align="center">
  <a href="https://github.com/nulllogic/astro-kompressor">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/nulllogic/astro-kompressor/master/.imgs/header_dark.png">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/nulllogic/astro-kompressor/master/.imgs/header_light.png">
      <img alt="astro-kompressor: smaller images, faster Astro builds. Image optimization with imgproxy and SVG optimization with SVGO." src="https://raw.githubusercontent.com/nulllogic/astro-kompressor/master/.imgs/header_light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
━━━━━━━ ❖ ━━━━━━━
</p>

<h1 align="center">astro-kompressor</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@nulllogic/astro-kompressor"><img alt="npm version" src="https://img.shields.io/npm/v/@nulllogic/astro-kompressor?style=flat&labelColor=17141F&color=E2366F&label=npm"></a>
  <a href="https://www.npmjs.com/package/@nulllogic/astro-kompressor"><img alt="npm downloads" src="https://img.shields.io/npm/dm/@nulllogic/astro-kompressor?style=flat&labelColor=17141F&color=7B5CFF"></a>
  <a href="https://astro.build"><img alt="Astro 7" src="https://img.shields.io/badge/astro-%5E7.0.0-FF7A18?style=flat&labelColor=17141F&logo=astro&logoColor=white"></a>
  <img alt="Node 22.12+" src="https://img.shields.io/badge/node-%E2%89%A522.12-7B5CFF?style=flat&labelColor=17141F&logo=nodedotjs&logoColor=white">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-E2366F?style=flat&labelColor=17141F"></a>
</p>

<p align="center">
  <b>An Astro integration that optimizes your build.</b><br>
  Images are resized and converted by <a href="https://imgproxy.net">imgproxy</a> and laid out for a CDN.<br>
  SVG files are minified with <a href="https://svgo.dev">SVGO</a>.
</p>

<p align="center">
– [ <a href="https://www.npmjs.com/package/@nulllogic/astro-kompressor">npm</a> ] — [ <a href="#getting-started">Quick start</a> ] — [ <a href="#options">Options</a> ] — [ <a href="https://github.com/nulllogic/astro-kompressor/issues">Bugs/Issues</a> ] –
</p>

<hr />

## Table of Contents

<details>
  <summary>↪ ≡˚ ✧ ━━━━⊱TOC⊰━━━━ ✧ ₊˚≡</summary>
<br />

- [Why astro-kompressor?](#why)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [How images work](#images)
  - [CDN layout and caching](#cdn-layout)
  - [Running imgproxy](#imgproxy)
- [SVG optimization](#svg)
- [Build output](#build-output)
- [AI assistants](#ai)
- [Options](#options)
- [Roadmap](#roadmap)
- [Development](#development)
- [Contributing](#contributing)
- [License](#license)

<br />
</details>

<hr />

<a id="why"></a>

## ┌ 🤔 Why astro-kompressor? ┐

Astro's built-in image service resizes every image inside the build process with sharp. On a site with hundreds of photos, that makes builds slow, and the results end up in a flat `_astro/` folder with names nobody can read.

**astro-kompressor** moves that work to [imgproxy](https://imgproxy.net), a fast, dedicated image server, and keeps everything you already use:

- `<Image>`, `<Picture>` and `getImage()` work the same: **no changes to your components**.
- Variants keep the **folder structure of their source files**, so your CDN is easy to browse and purge.
- File names include a **content hash**, so the CDN can cache them forever.
- Images that have **already been rendered are reused**, so a rebuild only processes what changed.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="features"></a>

## ┌ ✨ Features ┐

| | |
|---|---|
| 🖼️ **imgproxy image service** | Resizing and format conversion (WebP, AVIF, …) are done by imgproxy, both in `astro dev` and in `astro build`. |
| 🗂️ **CDN-ready output** | `src/content/blog/post/cover.jpg` becomes `https://cdn.example.com/blog/post/cover-640x360.1a2b3c4d.webp`. |
| 🔒 **Immutable, content-hashed files** | The hash covers the source bytes and the processing options, so `Cache-Control: immutable` is safe. |
| ⚡ **Incremental builds** | Variants already in the output folder are not rendered again. |
| 🧹 **Prunes unused originals** | Originals that nothing links to are removed from `_astro/`. |
| ✒️ **SVG optimization** | SVGO's `preset-default`, tuned to keep `prefers-color-scheme` in favicons. |
| 🔐 **Signed URLs** | Optional imgproxy `key`/`salt` support. |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="prerequisites"></a>

### ⓘ Prerequisites

- [🚀 Astro](https://astro.build) `^7.0.0`
- [💻 Node](https://nodejs.org) `>= 22.12`
- [🐳 imgproxy](https://imgproxy.net), for example in Docker (only needed for image optimization)

<hr />

<a id="getting-started"></a>

## ┌ 🧭 Getting started ┐

**1. Install the package**

```sh
npm i @nulllogic/astro-kompressor
# or
pnpm add @nulllogic/astro-kompressor
# or
yarn add @nulllogic/astro-kompressor
```

**2. Add the integration** to `astro.config.mjs`

```js
// astro.config.mjs
import {defineConfig} from 'astro/config';
import kompressor from '@nulllogic/astro-kompressor';

export default defineConfig({
  integrations: [
    kompressor({
      images: {
        imgproxy: {
          url: 'http://imgproxy:8080',          // used by the build
          publicUrl: 'http://localhost:8080',   // used by the browser in `astro dev`
        },
        cdn: {
          url: 'https://cdn.example.com',
          outDir: './cdn',                      // upload this folder to the CDN
        },
      },
      svg: true,
    }),
  ],
  image: {
    // CSS for layout="constrained" / "full-width" images
    responsiveStyles: true,
  },
});
```

> [!TIP]
> Only want SVG optimization? Call `kompressor()` with no options. Without `images`, Astro's default image service is kept.

**3. Start imgproxy** (see [Running imgproxy](#imgproxy)), then run `astro dev` or `astro build` as usual. 🙌

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="images"></a>

## ┌ 🖼️ How images work ┐

| Command        | `src` / `srcset` point to                                                 |
|----------------|---------------------------------------------------------------------------|
| `astro dev`    | imgproxy (`imgproxy.publicUrl`); images are resized on request             |
| `astro build`  | files rendered once by imgproxy into `cdn.outDir`, linked from `cdn.url`   |

Use Astro's own props as usual: `widths`, `densities`, `sizes`, `layout`, `fit`, `position`, `quality`, `background`, and `formats` on `<Picture>`.

```astro
---
import {Picture} from 'astro:assets';
import cover from '../content/blog/2025/post/cover.jpg';
---
<Picture src={cover} widths={[640, 960, 1280]} formats={['avif', 'webp']} alt="Cover" />
```

<a id="cdn-layout"></a>

### CDN layout and caching

Variants keep the folders of their source file:

```
src/content/blog/2025/post/cover.jpg
  → https://cdn.example.com/blog/2025/post/cover-640x360.1a2b3c4d.webp
```

- **Hashed names.** The hash covers the source bytes and the processing options. A changed image gets a new name, so the CDN can cache files forever (`Cache-Control: max-age=31536000, immutable`).
- **Reuse between builds.** Files already in `cdn.outDir` are reused. Keep that folder between builds (for example in your CI cache) and unchanged images are not rendered again.
- **Left untouched:** SVG images are copied as they are (and optimized by SVGO). Remote images and `/public` paths are not processed.
- **Pruning.** Original images that nothing links to are removed from `_astro/` after the build (`pruneOriginals`). Images used directly, such as `image.src` in an `og:image`, are kept.

<a id="imgproxy"></a>

### Running imgproxy

imgproxy needs read access to the original files. With the default `source: "local:///"`, set `IMGPROXY_LOCAL_FILESYSTEM_ROOT` to a folder that contains the project's `src/` and `public/`:

```yaml
# compose.yaml
services:
  imgproxy:
    image: ghcr.io/imgproxy/imgproxy:v4
    environment:
      IMGPROXY_LOCAL_FILESYSTEM_ROOT: /images
      IMGPROXY_ALLOWED_SOURCES: local://
      # Animated GIFs: allow every frame (the resolution limit counts all frames)
      IMGPROXY_MAX_ANIMATION_FRAMES: 1000
      IMGPROXY_MAX_SRC_RESOLUTION: 500
    volumes:
      - ./src:/images/src:ro
      - ./public:/images/public:ro
    ports:
      - 127.0.0.1:8080:8080
```

> [!WARNING]
> Without `key`/`salt` the URLs are unsigned (`/insecure/…`), so keep imgproxy private: bind it to localhost or an internal network. If you set `IMGPROXY_KEY`/`IMGPROXY_SALT`, pass the same values as `imgproxy.key`/`imgproxy.salt`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="svg"></a>

## ┌ ✒️ SVG optimization ┐

All SVG files in the build output are optimized with [SVGO](https://svgo.dev) (multipass). A file is only rewritten when it gets smaller. Every file and the totals are [logged](#build-output) at the end of the build.

- `svg: true` (the default) runs SVGO's `preset-default` **without `inlineStyles`**. That plugin would drop `@media` rules, such as `prefers-color-scheme` in self-adaptive favicons.
- Pass an SVGO config to choose the plugins yourself. Your `plugins` replace the default list:

```js
kompressor({
  svg: {
    plugins: [
      {name: 'preset-default', params: {overrides: {inlineStyles: false}}},
      'removeDimensions',
    ],
  },
});
```

- `svg: false` turns it off.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="build-output"></a>

## ┌ 📊 Build output ┐

After `astro build`, astro-kompressor logs every processed file and how much smaller it got: image variants grouped by their source, pruned originals and SVG files.

```
[astro-kompressor] images: 2 image(s) (3.38 MB) → 5 variant(s) (314.5 KB), 3 rendered, 2 reused; variants are 97.7% smaller than their originals
[astro-kompressor]   src/assets/chart.png (20.4 KB)
[astro-kompressor]     ▶ chart-400x267.baaedf5a.webp             490 B   −97.7%
[astro-kompressor]   src/assets/photos/cover.jpg (3.36 MB)
[astro-kompressor]     ▶ photos/cover-640x427.79a1a86d.avif    12.9 KB   −99.6%  (reused)
[astro-kompressor]     ▶ photos/cover-640x427.aa2fd3fe.webp    10.9 KB   −99.7%  (reused)
[astro-kompressor]     ▶ photos/cover-1280x853.93b29184.avif  124.5 KB   −96.4%
[astro-kompressor]     ▶ photos/cover-1280x853.c9e1a51a.webp  165.7 KB   −95.2%
[astro-kompressor] images: removed 2 unused original(s) from _astro/, kept 0
[astro-kompressor]   - _astro/chart.C4PFqNEL.png
[astro-kompressor]   - _astro/cover.BSKuCp-J.jpg
[astro-kompressor] svg: 1 file(s) 325 B → 206 B (saved 36.6%)
[astro-kompressor]   ▶ favicon.svg  325 B → 206 B  −36.6%
```

`(reused)` marks variants that were already in `cdn.outDir` from an earlier build and were not rendered again.

Too much for a big site? Keep only the totals, or turn the log off:

```js
kompressor({
  logging: 'summary',   // true (default) | 'summary' | false
});
```

Warnings, such as an SVG that SVGO can't parse, are always shown.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="ai"></a>

## ┌ 🤖 AI assistants ┐

Every build writes a JSON report with each optimized file, its size before and after, and the totals:

```
.astro/integrations/astro-kompressor/report.json
```

It is not part of the build output, so it is never deployed. To let coding agents find it by themselves, turn on `agentsMd`:

```js
kompressor({
  agentsMd: true,
});
```

The build then adds a short block to the `AGENTS.md` in your project root (or creates the file). It tells the assistant where the report is and how to show it. Everything outside the block's markers stays as it is. Now you can ask:

> What did astro-kompressor save in the last build?

- **Claude Code** reads `AGENTS.md` by itself (v2.1.277 or later) if the folder has no `CLAUDE.md`. If you have one, add the line `@AGENTS.md` to it. The build reminds you, but never edits `CLAUDE.md`.
- **Claude or ChatGPT in the browser** can't see your project: upload `report.json` to the chat. The instructions are included in the file.

To write no report, set `report: false`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="options"></a>

## ┌ ⚙️ Options ┐

| Option | Default | Description |
|---|---|---|
| `images.imgproxy.url` | — | imgproxy URL for the build **(required)** |
| `images.imgproxy.publicUrl` | `url` | imgproxy URL for the browser in dev |
| `images.imgproxy.source` | `"local:///"` | Prefix of the source URL; the file path from the project root is appended (`s3://bucket/`, `http://host/`, …) |
| `images.imgproxy.key`, `salt` | — | Hex key and salt to sign URLs |
| `images.imgproxy.concurrency` | `8` | Parallel imgproxy requests during the build |
| `images.cdn.url` | `"/_images"` | Public base URL of the variants |
| `images.cdn.outDir` | `<outDir>/_images` | Where the build writes the variants |
| `images.stripPrefixes` | `["src/content/", "src/assets/", "src/", "public/"]` | Removed from the start of the CDN path |
| `images.quality` | imgproxy default | Quality (1–100) when an image has no `quality` prop |
| `images.pruneOriginals` | `true` | Delete unused originals from `_astro/` |
| `svg` | `true` | `false`, `true` or an SVGO config |
| `report` | `true` | Write the [JSON report](#ai) |
| `agentsMd` | `false` | Add instructions for AI assistants to `AGENTS.md` (needs `report`) |
| `logging` | `true` | `true` logs every file and the totals, `"summary"` only the totals, `false` nothing |

All options are typed: your editor will autocomplete them and show their docs.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="roadmap"></a>

## ┌ 🗺️ Roadmap ┐

- [x] Image optimization with imgproxy
- [x] SVG optimization with SVGO
- [ ] HTML minification
- [ ] CSS minification
- [ ] JS minification

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="development"></a>

## ┌ 🛠️ Development ┐

```sh
make watch      # tsc --watch in Docker
npm run build   # compile to dist/
```

The header images are generated by a script. Edit `.imgs/src/banner.mjs`, then run `node .imgs/src/banner.mjs`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="contributing"></a>

## ┌ 🤝 Contributing ┐

Bug reports, ideas and pull requests are welcome! Please [open an issue](https://github.com/nulllogic/astro-kompressor/issues/new/choose) first to discuss bigger changes, and follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md).

If this project saves you build minutes, consider [supporting it on Patreon](https://www.patreon.com/vladimirlukyanov) ❤️

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<hr />

<a id="license"></a>

## ┌ 📜 License ┐

[MIT](LICENSE) © NullLogic

<hr />

<p align="center">
  <a href="https://nulllogic.net/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/nulllogic/astro-kompressor/master/.imgs/logo_nulllogic_dark.png">
      <img alt="NullLogic" src="https://raw.githubusercontent.com/nulllogic/astro-kompressor/master/.imgs/logo_nulllogic.png">
    </picture>
  </a>
</p>
