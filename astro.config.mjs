// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';

const RESUME_DIR = path.resolve(process.env.RESUME_DIR ?? '../vchudaev_resume');
const IMG_CACHE = path.resolve('.cache/img');

/** Serve resized screenshots from .cache/img in dev, and copy the ones the pages use to /img/ on build. */
function screenshots() {
  return {
    name: 'screenshots',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use('/img', (req, res, next) => {
          const file = path.join(IMG_CACHE, path.basename(decodeURIComponent(req.url ?? '')));
          if (!fs.existsSync(file)) return next();
          res.setHeader('Content-Type', file.endsWith('.avif') ? 'image/avif' : file.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
          fs.createReadStream(file).pipe(res);
        });
      },
      'astro:build:done': ({ dir }) => {
        const root = new URL(dir).pathname;
        const out = path.join(root, 'img');
        fs.mkdirSync(out, { recursive: true });
        const used = new Set();
        for (const f of fs.readdirSync(root, { recursive: true })) {
          if (!/\.(html|js)$/.test(String(f))) continue;
          for (const m of fs.readFileSync(path.join(root, String(f)), 'utf8').matchAll(/\/img\/([\w.-]+\.(?:jpg|webp|avif))/g)) used.add(m[1]);
        }
        for (const name of used) fs.copyFileSync(path.join(IMG_CACHE, name), path.join(out, name));
      },
    },
  };
}

/** Copy the resume PDFs listed in the resume README to /resume/ in the build output. */
function resumeFiles() {
  return {
    name: 'resume-files',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = path.join(new URL(dir).pathname, 'resume');
        fs.mkdirSync(out, { recursive: true });
        const readme = fs.readFileSync(path.join(RESUME_DIR, 'README.md'), 'utf8');
        for (const m of readme.matchAll(/\[PDF\]\(([^)]+\.pdf)\)/gi)) {
          const src = path.join(RESUME_DIR, decodeURIComponent(m[1]));
          if (fs.existsSync(src)) fs.copyFileSync(src, path.join(out, path.basename(src)));
        }
      },
    },
  };
}

export default defineConfig({
  site: 'https://vchudaev.dev',
  integrations: [screenshots(), resumeFiles()],
  vite: {
    server: { fs: { allow: ['.', RESUME_DIR] } },
  },
});
