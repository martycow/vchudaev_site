// Personal photos (portrait, About, events). Masters live in src/assets/photos/ (already cropped, EXIF stripped).
// At build time sharp makes AVIF + WebP in a few widths; they go through the same .cache/img -> /img/ path as screenshots.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CACHE_DIR } from './images';

const PHOTO_DIR = path.resolve('src/assets/photos');

export type Photo = { avif: string; webp: string; src: string; w: number; h: number; alt: string };

/** A <picture>-ready photo: srcsets in AVIF and WebP for each width, plus the master's aspect ratio. */
export async function photo(file: string, alt: string, widths: number[]): Promise<Photo | null> {
  if (!file) return null;
  const src = path.join(PHOTO_DIR, file);
  if (!fs.existsSync(src)) throw new Error(`photo not found: src/assets/photos/${file}`);
  const data = fs.readFileSync(src);
  const meta = await sharp(data).metadata();
  const W = meta.width ?? 0, H = meta.height ?? 0;
  const ws = [...new Set(widths.map((w) => Math.min(w, W)))].sort((a, b) => a - b);
  const slug = path.parse(file).name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const sets: Record<'avif' | 'webp', string[]> = { avif: [], webp: [] };
  for (const w of ws) {
    const digest = crypto.createHash('sha1').update(data).update(String(w)).digest('hex').slice(0, 12);
    for (const fmt of ['avif', 'webp'] as const) {
      const name = `photo-${slug}-${w}-${digest}.${fmt}`;
      const dst = path.join(CACHE_DIR, name);
      if (!fs.existsSync(dst)) {
        const out = sharp(data).resize({ width: w, withoutEnlargement: true });
        await (fmt === 'avif' ? out.avif({ quality: 55, effort: 6 }) : out.webp({ quality: 80 })).toFile(dst);
      }
      sets[fmt].push(`/img/${name} ${w}w`);
    }
  }
  return { avif: sets.avif.join(', '), webp: sets.webp.join(', '), src: sets.webp[sets.webp.length - 1].split(' ')[0], w: W, h: H, alt };
}
