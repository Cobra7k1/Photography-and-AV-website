import type { APIRoute } from 'astro';
import { origin } from '../lib/seo';

export const GET: APIRoute = ({site,url}) => new Response(
  `User-agent: *\nAllow: /\nSitemap: ${origin(site,url)}/sitemap.xml\n`,
  {headers:{'Content-Type':'text/plain; charset=utf-8'}}
);
