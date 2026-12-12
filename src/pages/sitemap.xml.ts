// /sitemap.xml: the home page and every content page from `[[pages]]` in src/content.toml.
import { hasHome, hasTranslation, pages, readConfig } from '../lib/data';

export function GET() {
  const cfg = readConfig();
  const base = String(cfg.site?.base_url ?? 'https://vchudaev.dev').replace(/\/$/, '');
  const urls = ['/', ...(hasHome('ru') ? ['/ru/'] : []), ...pages(cfg).map((p: any) => `/${p.slug}/`), ...pages(cfg).filter((p: any) => hasTranslation(p.file, 'ru')).map((p: any) => `/ru/${p.slug}/`)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
