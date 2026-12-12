// Tiny Markdown helpers for the resume repo files (ported from the old build.py).

export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

export function safeUrl(url: string): string | null {
  url = url.trim().replace(/^<|>$/g, '');
  // Web and mail addresses, plus links inside the site ("/uses/", "#contact").
  return /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(url) ? url : null;
}

function emph(s: string): string {
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return s.replace(/(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])/g, '<i>$1</i>');
}

/** Inline markdown: [text](url), <autolink>, **bold**, *italic*. Escapes everything else. */
export function inlineMd(text: string, repoLinkBase?: string): string {
  const anchors: string[] = [];
  const keep = (a: string) => `\x00${anchors.push(a) - 1}\x00`;
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|<((?:https?:\/\/|mailto:)[^>]+)>|<([^@\s>]+@[^\s>]+)>/g;
  const out = text.replace(pattern, (_m, label, url, auto, mail) => {
    if (label !== undefined) {
      let good = safeUrl(url);
      if (!good && repoLinkBase && !/^\w+:/.test(url)) good = `${repoLinkBase}/${url}`;
      return keep(good ? `<a href="${esc(good)}">${emph(esc(label))}</a>` : emph(esc(label)));
    }
    if (auto) return keep(`<a href="${esc(auto)}">${esc(auto)}</a>`);
    return keep(`<a href="mailto:${esc(mail)}">${esc(mail)}</a>`);
  });
  return emph(esc(out)).replace(/\x00(\d+)\x00/g, (_m, i) => anchors[Number(i)]);
}

export function stripMd(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<([^>]+)>/g, '$1')
    .replaceAll('**', '')
    .replaceAll('*', '')
    .trim();
}

/** Map every heading (text stripped, lower case) to the text under it, up to the next heading. */
export function mdSections(md: string): Map<string, string> {
  const sections = new Map<string, string>();
  let current: string | null = null;
  let buf: string[] = [];
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^#{1,6}\s+(.*)$/);
    if (m) {
      if (current !== null) sections.set(current, buf.join('\n'));
      current = stripMd(m[1]).toLowerCase();
      buf = [];
    } else buf.push(line);
  }
  if (current !== null) sections.set(current, buf.join('\n'));
  return sections;
}

/** Rows of the first Markdown table in a block, header row dropped. */
export function mdTable(block: string): string[][] {
  const rows: string[][] = [];
  for (let line of block.split(/\r?\n/)) {
    line = line.trim();
    if (!line.startsWith('|')) {
      if (rows.length) break;
      continue;
    }
    const cells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (cells.filter(Boolean).every((c) => /^:?-{2,}:?$/.test(c))) continue;
    rows.push(cells);
  }
  return rows.slice(1);
}

export function kvTable(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of mdTable(block)) if (r.length >= 2) out[stripMd(r[0]).toLowerCase()] = r[1];
  return out;
}

/** `---` frontmatter with flat `key: value` lines, and the text after it. */
export function frontmatter(text: string): { meta: Record<string, string>; body: string } {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) meta[kv[1].toLowerCase()] = kv[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { meta, body: text.slice(m[0].length) };
}

export type Shot = { thumb: string; full: string; alt: string };

/**
 * Block Markdown for the content pages: headings, paragraphs, lists, quotes, code, rules, tables and images.
 * `shot` turns an image path into its resized URLs. Lines with only images become one gallery.
 * Raw HTML is escaped, so a page can never add a script or a style.
 */
export async function blockMd(md: string, shot: (path: string, alt: string) => Promise<Shot | null>): Promise<string> {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  const image = /^!\[([^\]]*)\]\(([^)]+)\)$/;
  let i = 0;
  const headingIds = new Set<string>();
  const slug = (s: string) => {
    const base = stripMd(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
    let id = base;
    for (let i = 2; headingIds.has(id); i++) id = base + '-' + i;
    headingIds.add(id);
    return id;
  };
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { i++; continue; }
    if (t.startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    const h = t.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = Math.min(h[1].length + 1, 4); // the page title is the only h1
      out.push(`<h${level} id="${slug(h[2])}">${inlineMd(h[2])}</h${level}>`);
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(t)) { out.push('<hr>'); i++; continue; }
    // A YouTube video on its own line: @[caption](https://www.youtube.com/watch?v=ID). Embedded from youtube-nocookie.com.
    const video = t.match(/^@\[([^\]]*)\]\((?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})[^)]*\)$/);
    if (video) {
      const cap = video[1];
      out.push(`<figure class="video"><iframe src="https://www.youtube-nocookie.com/embed/${video[2]}" title="${esc(cap || 'Video')}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>${cap ? `<figcaption>${inlineMd(cap)}</figcaption>` : ''}</figure>`);
      i++;
      continue;
    }
    if (image.test(t)) {
      const shots: string[] = [];
      while (i < lines.length && (image.test(lines[i].trim()) || !lines[i].trim())) {
        const m = lines[i].trim().match(image);
        i++;
        if (!m) { if (i < lines.length && image.test(lines[i].trim())) continue; break; }
        const s = await shot(m[2].trim(), m[1]);
        if (s) shots.push(`<figure><img class="zoom" src="${s.thumb}" data-full="${s.full}" data-cap="${esc(s.alt)}" alt="${esc(s.alt)}" loading="lazy">${s.alt ? `<figcaption>${esc(s.alt)}</figcaption>` : ''}</figure>`);
      }
      if (shots.length) out.push(`<div class="shots n${Math.min(shots.length, 3)}" data-group>${shots.join('')}</div>`);
      continue;
    }
    if (t.startsWith('>')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) quote.push(lines[i++].trim().replace(/^>\s?/, ''));
      out.push(`<blockquote>${inlineMd(quote.join(' '))}</blockquote>`);
      continue;
    }
    if (t.startsWith('|')) {
      const block: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) block.push(lines[i++]);
      const head = block[0].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const rows = mdTable(block.join('\n'));
      out.push(`<div class="tbl"><table><thead><tr>${head.map((c) => `<th>${inlineMd(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inlineMd(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const bullet = /^([-*+]|\d+[.)])\s+(.*)$/;
    if (bullet.test(t)) {
      const ordered = /^\d/.test(t);
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].trim().match(bullet);
        if (m) items.push(m[2]);
        else if (lines[i].trim() && /^\s+/.test(lines[i]) && items.length) items[items.length - 1] += ' ' + lines[i].trim();
        else break;
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((x) => `<li>${inlineMd(x)}</li>`).join('')}</${tag}>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>|\||```|!\[)/.test(lines[i].trim()) && !bullet.test(lines[i].trim())) para.push(lines[i++].trim());
    if (para.length) out.push(`<p>${inlineMd(para.join(' '))}</p>`);
    else i++;
  }
  return out.join('\n');
}
