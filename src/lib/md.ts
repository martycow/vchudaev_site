// Tiny Markdown helpers for the résumé repo files (ported from the old build.py).

export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

export function safeUrl(url: string): string | null {
  url = url.trim().replace(/^<|>$/g, '');
  return /^(https?:\/\/|mailto:)/i.test(url) ? url : null;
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
