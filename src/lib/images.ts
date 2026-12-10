// Screenshots from the resume repo, resized to WebP (or JPEG for social cards) with sharp at build time.
// Files go to .cache/img/ (kept between builds); astro.config.mjs copies the ones the page uses to /img/.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { RESUME_DIR } from './resume';

export const CACHE_DIR = path.resolve('.cache/img');
export const IMG_EXT = /\.(png|jpe?g|webp)$/i;
const done = new Map<string, string>();

/** URL of a resume-repo image (path like "Showcase/2025 - Pantheon/Gameplay.png"), at most `width` px wide. */
export async function img(rel: string, width = 1400, fmt: 'webp' | 'jpg' = 'webp'): Promise<string> {
  const key = `${rel}@${width}.${fmt}`;
  const hit = done.get(key);
  if (hit) return hit;
  // "photos/<file>" is a personal photo kept in this repo (src/assets/photos/); anything else lives in the resume repo.
  const src = rel.startsWith('photos/') ? path.resolve('src/assets', rel) : path.join(RESUME_DIR, rel);
  if (!fs.existsSync(src)) throw new Error(`image not found: ${rel}`);
  const data = fs.readFileSync(src);
  const digest = crypto.createHash('sha1').update(data).update(String(width)).digest('hex').slice(0, 16);
  const folder = path.basename(path.dirname(rel)).replace(/^\d{4}\s*-\s*/, '');
  const slug = `${folder} ${path.parse(rel).name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'img';
  const name = `${slug}-${digest}.${fmt}`;
  const dst = path.join(CACHE_DIR, name);
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const out = sharp(data).rotate().resize({ width, withoutEnlargement: true }).flatten({ background: '#ffffff' });
    await (fmt === 'webp' ? out.webp({ quality: 80 }) : out.jpeg({ quality: 82, progressive: true, mozjpeg: true })).toFile(dst);
  }
  const url = `/img/${name}`;
  done.set(key, url);
  return url;
}

/** Repo-relative image paths inside one Showcase folder, sorted. */
export function folderImages(folder: string): string[] {
  const dir = path.join(RESUME_DIR, folder);
  return fs.readdirSync(dir).filter((f) => IMG_EXT.test(f)).sort().map((f) => path.posix.join(folder, f));
}
