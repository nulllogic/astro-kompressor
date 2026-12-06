# astro-kompressor

Astro integration that optimizes the build:

- **Images** with [imgproxy](https://imgproxy.net): `<Image>`, `<Picture>` and `getImage()` keep working, but resizing and conversion is done by imgproxy, and the variants can live on a CDN with the folder structure of the source files.
- **SVG** with [SVGO](https://svgo.dev).

HTML, CSS and JS minification will follow.

## Install

```sh
npm i @nulllogic/astro-kompressor
```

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

## Images

| Command      | `src` / `srcset` point to                                   |
|--------------|-------------------------------------------------------------|
| `astro dev`  | imgproxy (`imgproxy.publicUrl`), resized on request          |
| `astro build`| files rendered once by imgproxy into `cdn.outDir`, linked from `cdn.url` |

Variants keep the folders of their source file:

```
src/content/blog/2025/post/cover.jpg
  → https://cdn.example.com/blog/2025/post/cover-640x360.1a2b3c4d.webp
```

- The hash covers the source bytes and the processing options. A changed image gets a new name, so the CDN can cache files forever (`Cache-Control: max-age=31536000, immutable`).
- Files already in `cdn.outDir` are reused: keep the folder between builds and unchanged images are not rendered again.
- Use Astro's own props: `widths`, `densities`, `sizes`, `layout`, `fit`, `position`, `quality`, `background`, and `formats` on `<Picture>`.
- SVG images are copied as they are (and optimized by SVGO). Remote images and `/public` paths are left untouched.
- Original images that nothing links to are removed from `_astro/` after the build (`pruneOriginals`). Images used directly, such as `image.src` in an `og:image`, are kept.

### imgproxy

imgproxy needs read access to the originals. With the default `source: "local:///"`, set `IMGPROXY_LOCAL_FILESYSTEM_ROOT` to a folder that contains the project's `src/` and `public/`:

```yaml
# compose.yaml
services:
  imgproxy:
    image: ghcr.io/imgproxy/imgproxy:v4
    environment:
      IMGPROXY_LOCAL_FILESYSTEM_ROOT: /images
      IMGPROXY_ALLOWED_SOURCES: local://
      # Animated GIFs: allow every frame (resolution counts all frames)
      IMGPROXY_MAX_ANIMATION_FRAMES: 1000
      IMGPROXY_MAX_SRC_RESOLUTION: 500
    volumes:
      - ./src:/images/src:ro
      - ./public:/images/public:ro
    ports:
      - 127.0.0.1:8080:8080
```

Without `key`/`salt` the URLs are unsigned (`/insecure/…`), so keep imgproxy private (bound to localhost or an internal network). With `IMGPROXY_KEY`/`IMGPROXY_SALT` set, pass the same values as `imgproxy.key`/`imgproxy.salt`.

## Options

| Option | Default | |
|---|---|---|
| `images.imgproxy.url` | — | imgproxy URL for the build (required) |
| `images.imgproxy.publicUrl` | `url` | imgproxy URL for the browser in dev |
| `images.imgproxy.source` | `"local:///"` | Prefix of the source URL; the file path from the project root is appended |
| `images.imgproxy.key`, `salt` | — | Hex key and salt to sign URLs |
| `images.imgproxy.concurrency` | `8` | Parallel imgproxy requests during the build |
| `images.cdn.url` | `"/_images"` | Public base URL of the variants |
| `images.cdn.outDir` | `<outDir>/_images` | Where the build writes the variants |
| `images.stripPrefixes` | `["src/content/", "src/assets/", "src/", "public/"]` | Removed from the start of the CDN path |
| `images.quality` | imgproxy default | Quality when an image has no `quality` prop |
| `images.pruneOriginals` | `true` | Delete unused originals from `_astro/` |
| `svg` | `true` | `false`, `true` or an SVGO config |
| `verbose` | `false` | Log every file |

`svg: true` runs SVGO's `preset-default` without `inlineStyles`, which would drop `@media` rules such as `prefers-color-scheme` in self-adaptive favicons.

## Development

```sh
make watch   # tsc --watch in Docker
npm run build
```
