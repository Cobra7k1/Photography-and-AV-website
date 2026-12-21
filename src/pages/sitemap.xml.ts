import type { APIRoute } from 'astro';
import { origin, pages, pendingPortfolio } from '../lib/seo';

export const GET: APIRoute = ({site, url}) => {
  const base = origin(site, url);
  const entries = Object.keys(pages).filter(path => !pendingPortfolio(path)).flatMap(path =>
    ['', '/es'].map(prefix => `<url><loc>${base}${prefix}${path}</loc></url>`)
  );
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('\n')}</urlset>`,
    { headers: {'Content-Type':'application/xml; charset=utf-8'} });
};
