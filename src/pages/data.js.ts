// window.P for app.js. A separate file (not an inline script) because the CSP in nginx allows only script-src 'self'.
import type { APIRoute } from 'astro';
import { buildData } from '../lib/data';

export const GET: APIRoute = async () => {
  const { P } = await buildData();
  const js = '// Generated from the vchudaev_resume repo and src/content.toml. Do not edit.\n'
    + 'window.P=' + JSON.stringify(P).replace(/<\//g, '<\\/') + ';\n';
  return new Response(js, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
};
