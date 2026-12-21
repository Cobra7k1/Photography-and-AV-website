import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';

export default defineConfig({
  site: process.env.SITE_URL || process.env.URL || undefined,
  output: 'server',
  adapter: netlify(),
});