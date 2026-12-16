// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Deployment target.
 *
 * Configured for a GitHub Pages *project* site, which serves from a
 * sub-path. Two things to change if you move to a custom domain or a
 * Netlify/Vercel-style root deploy:
 *
 *   1. Set `site` to the new origin (e.g. 'https://imrangel.com').
 *   2. Delete the `base` line entirely.
 *
 * `site` is not cosmetic: canonical URLs, Open Graph tags and sitemap.xml
 * are all derived from it, so a wrong value ships wrong metadata.
 */
const SITE = 'https://isabellasonoma.github.io';
const BASE = '/imrangel-website';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'ignore',

  integrations: [sitemap()],

  build: {
    // `about/index.html`, served as `/about/`. Keeps the canonical URL and the
    // URL people actually land on identical — emitting `about.html` instead
    // made canonical point at `/about.html` while every link pointed at
    // `/about`, which is two URLs for one page as far as a crawler is
    // concerned.
    format: 'directory',
  },

  image: {
    // sharp handles the AVIF/WebP derivatives at build time.
    service: { entrypoint: 'astro/assets/services/sharp' },
    // Every <Image> gets srcset/sizes and intrinsic width+height by default,
    // which is what keeps images from causing layout shift.
    layout: 'constrained',
    responsiveStyles: true,
  },

  /**
   * Fonts are downloaded at build time and served from our own origin.
   *
   * This replaces the previous Google Fonts <link>, which had a real bug: it
   * requested `Newsreader:opsz,wght@6..72,254` — a single static weight of 254
   * — while the stylesheet asked for weights 350, 450, 500 and 600. None of
   * those existed, so the browser was synthesising them. Declaring the weights
   * here means the ones we use are the ones we get.
   *
   * Self-hosting also removes a third-party request from the critical path and
   * generates metric-matched fallbacks, so text does not reflow when the real
   * font arrives.
   */
  fonts: [
    {
      // Fontsource rather than Google: the Google provider resolves Newsreader
      // to a per-axis instance URL that 404s, and using one provider for both
      // families keeps the build reproducible.
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-sans',
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'Segoe UI', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Newsreader',
      cssVariable: '--font-serif',
      weights: [300, 400, 500, 600],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
    },
    {
      // The tide-pool page's display face: a soft, slightly wonky serif.
      provider: fontProviders.fontsource(),
      name: 'Fraunces',
      cssVariable: '--font-display',
      weights: [300, 500, 700],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'serif'],
    },
  ],

  vite: {
    build: {
      // three.js is large and only used by the hero island; keeping it in its
      // own chunk means the rest of the site is unaffected by it.
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) return 'three';
          },
        },
      },
    },
  },
});
