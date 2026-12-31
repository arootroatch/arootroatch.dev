import { defineConfig, envField } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// Static by default; routes that need a server (the contact API) opt out
// with `export const prerender = false`.
export default defineConfig({
  output: 'static',
  site: 'https://www.arootroatch.dev',
  adapter: vercel(),
  // CSS goes in the HTML: a first visit paints without waiting for more files.
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap()],
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret' }),
      HCAPTCHA_SECRET: envField.string({ context: 'server', access: 'secret' }),
      PUBLIC_HCAPTCHA_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
    },
  },
  markdown: {
    // Both themes are emitted as CSS variables; the blog's prose styles pick
    // one based on html[data-theme] (dark is the default, matching :root).
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: 'dark',
    },
  },
});
