// Builds everything the page needs from content.toml + the resume repo (ported from the old build.py).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'smol-toml';
import { blockMd, esc, frontmatter, inlineMd, stripMd } from './md';
import { RESUME_DIR, RESUME_REPO_URL, Resume } from './resume';
import { folderImages, img } from './images';
import { photo } from './photos';

/** Width of the picture that opens on a click. */
const FULL = 2400;

export function readConfig(): any {
  return parse(fs.readFileSync(path.resolve('src/content.toml'), 'utf8'));
}

// What the page shows when content.toml says nothing. Every key can be set there.
// Design tokens ("The Engineer's Workshop"): warm canvas, cedar green, a little lime and coral.
const THEME = {
  band: '#315644', band_dark: '#223d30', accent: '#ea7963', ink: '#202923',
  background: '#f5f3ea', background_dark: '#141916', card: '#e7ede2', card_dark: '#222c26',
  surface: '#ffffff', surface_dark: '#1b221e', lime: '#dceb9b',
  mute: '#505d54', mute_dark: '#a7b2a8', border: '#d7dcd3', border_dark: '#313c35', green_dark: '#9cc7a9',
  heading_font: 'Bricolage Grotesque', body_font: 'Inter', mono_font: 'IBM Plex Mono', radius: 10,
};
const SECTIONS = [
  { id: 'work', nav: 'Work', kicker: 'Commercial projects', title: 'Selected work', intro: 'Gameplay systems, UI and tools on live mobile games and a PC MMORPG.' },
  { id: 'tools', nav: '', kicker: 'Engineering', title: 'Problems worth solving', intro: 'Short notes on technical problems, and the tools I built for designers.', tools_title: 'Tools for designers', dark: true },
  { id: 'projects', nav: 'Workshop', kicker: 'Personal projects', title: 'The Workshop', intro: 'Games and tools I make for myself.' },
  { id: 'skills', nav: 'About', kicker: 'About', title: 'About', skills_title: 'Skills', career_title: 'Career' },
];
const HEX = /^#[0-9a-f]{3,8}$/i;
const FONT = /^[A-Za-z0-9 ]{1,40}$/;

/** Colours and fonts, checked: a wrong value falls back to the default, so it cannot break the CSS. */
export function theme(cfg: any) {
  const t: any = { ...THEME };
  for (const [k, v] of Object.entries(cfg.theme ?? {})) {
    if (!(k in THEME)) continue;
    if (k === 'radius') { if (typeof v === 'number' && v >= 0 && v <= 40) t[k] = v; }
    else if (k.endsWith('_font')) { if (typeof v === 'string' && FONT.test(v)) t[k] = v; }
    else if (typeof v === 'string' && HEX.test(v)) t[k] = v;
  }
  const fam = (f: string, w: string) => `family=${f.trim().replace(/ +/g, '+')}:wght@${w}`;
  t.fonts_url = `https://fonts.googleapis.com/css2?${fam(t.heading_font, '600;700')}&${fam(t.body_font, '400;500;600')}&${fam(t.mono_font, '400;500')}&display=swap`;
  return t;
}

/** The content pages listed in content.toml (`[[pages]]`) that have a file and are not switched off. */
export function pages(cfg: any) {
  return (cfg.pages ?? [])
    .filter((p: any) => p.slug && /^[a-z0-9-]+$/.test(p.slug) && p.enabled !== false)
    .map((p: any) => ({ slug: p.slug as string, title: String(p.title ?? p.slug), nav: String(p.nav ?? p.title ?? p.slug), file: String(p.file ?? `src/content/pages/${p.slug}.md`), in_nav: p.in_nav !== false, in_footer: p.in_footer !== false }))
    .filter((p: any) => fs.existsSync(path.resolve(p.file)));
}

/** A translation of a page sits next to it in a folder named after the language: pages/ru/story.md. */
export const translatedFile = (file: string, lang: string) => path.join(path.dirname(file), lang, path.basename(file));
export const hasTranslation = (file: string, lang: string) => fs.existsSync(path.resolve(translatedFile(file, lang)));

/** One content page: HTML from its Markdown file. Images are paths in the resume repo. */
export async function buildPage(slug: string, lang = 'en') {
  const cfg = readConfig();
  const p = pages(cfg).find((x: any) => x.slug === slug);
  if (!p) throw new Error(`no page ${slug} in content.toml`);
  const file = lang === 'en' ? p.file : translatedFile(p.file, lang);
  const { meta, body } = frontmatter(fs.readFileSync(path.resolve(file), 'utf8'));
  const html = await blockMd(body, async (rel, alt) => {
    if (/^\w+:/.test(rel)) { console.warn(`warning: ${p.file}: only local images (resume repo or photos/) can be shown, skipped ${rel}`); return null; }
    const clean = decodeURIComponent(rel);
    return { thumb: await img(clean, 900), full: await img(clean, FULL), alt };
  });
  return { title: meta.title || p.title, description: meta.description || '', html };
}

const fileHash = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 10);

const shortUrl = (url: string) => url.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/$/, '');

export async function buildData() {
  const cfg: any = readConfig();
  const site = cfg.site ?? {};
  const r = new Resume(RESUME_DIR, site.resume_md ?? 'Gamedev/Gameplay/Resume_Gameplay_Engineer.md');
  const { primary, contact, prefs } = r;
  const github = r.githubUrl();

  const first = stripMd(primary['short name'] || primary['first name'] || '');
  const last = stripMd(primary['last name'] ?? '');
  const name: string = site.display_name || `${first} ${last}`.trim();
  const role: string = site.role || r.roleLine();
  const pitch = stripMd(site.pitch || r.summary());
  const email = stripMd(contact['e-mail'] ?? '');
  const linkedin = stripMd(contact['linkedin'] ?? '');
  const location = stripMd(contact['location'] ?? '');

  const meta: string[] = location ? [location] : [];
  if (prefs['preferred location']) meta.push('Prefers ' + stripMd(prefs['preferred location']));
  if (prefs['relocation']) meta.push(stripMd(prefs['relocation']));
  if (stripMd(primary['authorized to work in the u.s.'] ?? '').toLowerCase() === 'yes') meta.push('Authorized to work in the U.S.');

  // PDFs are copied to /resume/ by the resumeFiles integration in astro.config.mjs.
  const pdfs = r.resumePdfs()
    .filter(([, rel]) => fs.existsSync(path.join(r.root, rel)))
    // ?v=<hash of the file>: a new PDF gets a new URL, so Cloudflare and browsers never show a stale one.
    .map(([label, rel]) => [label, `resume/${encodeURIComponent(path.basename(rel))}?v=${fileHash(path.join(r.root, rel))}`] as const);

  const cases: any[] = [];
  for (const c of cfg.games ?? []) {
    let bullets: string[] = c.bullets ?? r.projectBullets(c.resume_project ?? c.title);
    bullets = bullets.slice(0, c.max_bullets ?? 6);
    // The first `lead_bullets` show at once; the rest open on a click ("More detail").
    const lead = Math.max(0, c.lead_bullets ?? 2);
    if (!bullets.length) console.warn(`warning: no bullets for ${c.title}`);
    let gal: string[][] = [];
    for (const g of c.gallery ?? []) gal.push([await img(g.image, 480), esc(g.caption ?? ''), await img(g.image, FULL)]);
    if (!gal.length && c.gallery_folder) {
      for (const f of folderImages(c.gallery_folder).slice(0, c.max_gallery ?? 6))
        gal.push([await img(f, 480), esc(path.parse(f).name), await img(f, FULL)]);
    }
    const cover = await img(c.cover);
    const og = await img(c.cover, 1200, 'jpg'); // social cards do not all read WebP
    cases.push({
      id: c.id, t: esc(c.title), short: esc(c.short ?? c.title),
      img: cover, set: `${await img(c.cover, 720)} 720w, ${cover} 1400w`, og, full: await img(c.cover, FULL), hero: await img(c.hero ?? c.cover, 1800), tall: c.tall ? 1 : 0,
      kind: esc(c.kind), stat: esc(c.stat), co: esc(c.company), yr: esc(c.years),
      summary: esc(c.summary ?? ''), about: esc(c.about ?? ''), role: esc(c.role ?? ''), platform: esc(c.platform ?? ''),
      page: c.page && /^[a-z0-9-]+$/.test(c.page) ? `/${c.page}/` : '',
      li: bullets.slice(0, lead).map((x) => inlineMd(x)),
      more: bullets.slice(lead).map((x) => inlineMd(x)),
      gal: gal.length ? gal : [[cover, esc(c.title), await img(c.cover, FULL)]],
      link: c.link_url ? [esc(c.link_label), c.link_url] : null,
      tags: (c.tags ?? []).map(esc),
    });
  }

  const tools: any[] = [];
  for (const t of cfg.tools ?? []) tools.push({ t: esc(t.title), img: await img(t.image, 900), full: await img(t.image, FULL), d: esc(t.text) });

  const projects: any[] = [];
  for (const p of cfg.projects ?? []) {
    if (p.enabled === false) continue;
    projects.push({
      status: esc(p.status ?? ''),
      t: esc(p.title), d: esc(p.text), s: esc(p.stack ?? ''),
      img: p.image ? await img(p.image, 1200) : null, full: p.image ? await img(p.image, FULL) : null, alt: esc(p.alt ?? p.title),
      link: p.link_url ? [esc(p.link_label), p.link_url] : null,
    });
  }

  // Engineering notes: a short problem, how I went at it, and what came out. Open on a click.
  const notes = (cfg.notes ?? []).filter((n: any) => n.title && n.text)
    .map((n: any) => ({ id: String(n.id ?? ''), game: String(n.game ?? ''), t: esc(n.title), where: esc(n.where ?? ''), d: String(n.text).split(/\n\s*\n/).map((x) => inlineMd(x.trim())), tags: (n.tags ?? []).map(esc) }));

  const noteIds = new Set<string>();
  for (const n of notes) {
    if (n.game && !cases.some(c => c.id === n.game)) throw new Error('Unknown note game: ' + n.game);
    if (!n.id && !n.game) continue;
    if (!/^[a-z0-9-]{1,40}$/.test(n.id) || noteIds.has(n.id)) throw new Error('Invalid or duplicate note id: ' + n.id);
    noteIds.add(n.id);
  }

  // "What I enjoy building" and the compact technology list.
  const interests = (cfg.interests ?? []).filter((x: any) => x.title).map((x: any) => ({ t: esc(x.title), d: inlineMd(String(x.text ?? '')) }));
  const stack = (cfg.stack ?? []).filter((x: any) => x.label).map((x: any) => [esc(x.label), esc(String(x.items ?? ''))]);

  const skills = r.skills().map(([k, v]) => [esc(k), stripMd(v).split(',').map((x) => esc(x.trim())).join(', ')]);

  const tl = r.experience().map((e) => {
    const gap = !stripMd(e.role);
    const sub = [stripMd(e.role), stripMd(e.type).toLowerCase()].filter(Boolean).join(', ');
    let what = inlineMd(e.project);
    if (e.note.trim()) what += (what ? ', ' : '') + inlineMd(e.note);
    return [esc(stripMd(e.years)), esc(stripMd(e.company)), esc(sub), gap ? '' : what];
  });
  const edu = r.education();
  if (edu) tl.push([esc(stripMd(edu.years)), esc(stripMd(edu.school).split(' (')[0]), esc(stripMd(edu.degree)), '']);

  const clist: string[][] = [];
  if (email) clist.push(['Email', esc(email), `mailto:${email}`]);
  if (linkedin) clist.push(['LinkedIn', esc(shortUrl(linkedin)), linkedin]);
  if (github) clist.push(['GitHub', esc(shortUrl(github)), github]);
  if (pdfs.length) clist.push(['Resume PDF', esc(pdfs[0][0]), pdfs[0][1]]);


  // Sections of the home page, in the order of `[[sections]]`. Unknown ids are dropped; missing ones keep their default place.
  const listed: any[] = (cfg.sections ?? []).filter((x: any) => SECTIONS.some((d) => d.id === x.id));
  const sections = [...listed, ...SECTIONS.filter((d) => !listed.some((x) => x.id === d.id))]
    .map((x) => ({ ...SECTIONS.find((d) => d.id === x.id)!, ...x }))
    .filter((x) => x.enabled !== false)
    .map((x, i) => ({ id: x.id as string, no: String(i + 1).padStart(2, '0'), nav: String(x.nav ?? ''), kicker: String(x.kicker ?? x.nav ?? ''), title: String(x.title ?? ''), intro: String(x.intro ?? ''), lead: String(x.lead ?? ''), interests_title: String(x.interests_title ?? 'What I enjoy building'), show_skills: !!x.show_skills, show_career: !!x.show_career, note: inlineMd(String(x.note ?? '')), tools_title: String(x.tools_title ?? 'Tools for designers'), skills_title: String(x.skills_title ?? 'Skills'), career_title: String(x.career_title ?? 'Career'), dark: !!x.dark, photo: x.photo ? { file: String(x.photo), alt: String(x.photo_alt ?? ''), caption: inlineMd(String(x.photo_caption ?? '')) } : null }));
  const pageList = pages(cfg);
  const nav: string[][] = [
    ...sections.filter((x) => x.nav).map((x) => [x.nav, `/#${x.id}`]),
    ...pageList.filter((p: any) => p.in_nav).map((p: any) => [p.nav, `/${p.slug}/`]),
    ...(cfg.nav ?? []).filter((n: any) => n.label && n.href).map((n: any) => [String(n.label), String(n.href)]),
    ['Contact', '/#contact'],
  ];
  const hero = cfg.hero ?? {};
  // The resume is one click away from every page.
  if (pdfs.length && hero.show_resume !== false) nav.splice(nav.length - 1, 0, [String(hero.resume_nav ?? 'Resume'), `/${pdfs[0][1]}`]);
  const about = cfg.about ?? {};
  // Personal photos: file names in src/assets/photos/.
  const heroPhoto = await photo(String(hero.photo ?? ''), String(hero.photo_alt ?? ''), [160, 320, 480]);
  const aboutPhoto = await photo(String(about.photo ?? ''), String(about.photo_alt ?? ''), [400, 720, 1080]);
  const secPhotos: Record<string, any> = {};
  for (const x of sections) if (x.photo) secPhotos[x.id] = { ...(await photo(x.photo.file, x.photo.alt, [720, 1280, 1920, 2400])), caption: x.photo.caption };
  const contactBox = cfg.contact ?? {};
  const footer = cfg.footer ?? {};

  const shortName = first || name.split(' ')[0];
  const P = {
    name: esc(name), short_name: esc(shortName), role: esc(role), pitch, meta: meta.map(esc),
    figs: (cfg.figures ?? []).map((f: any) => [esc(f.value), esc(f.label)]),
    cases, tools, projects, notes, interests, stack, skills, tl, contact: clist,
    headline: String(hero.headline ?? ''), intro: inlineMd(String(hero.intro ?? '')),
    email, location: esc(location),
    about: String(about.text ?? '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => inlineMd(x)),
    about_links: pageList.map((p: any) => [p.title, `/${p.slug}/`]),
    sections, nav, heroPhoto, aboutPhoto, secPhotos,
    hero: { primary_label: String(hero.primary_label ?? 'Explore my work'), primary_href: String(hero.primary_href ?? '#work'), resume_label: String(hero.resume_label ?? 'View resume'), show_resume: hero.show_resume !== false },
    contact_title: String(contactBox.title ?? "Let's make something worth playing."),
    contact_text: String(contactBox.text ?? "I am looking for a full-time gameplay or game software engineering role, remote or in Portland, and I am open to relocating within the U.S."),
    footer_text: String(footer.text ?? ''),
    footer_links: pageList.filter((p: any) => p.in_footer).map((p: any) => [p.nav, `/${p.slug}/`]),
  };
  const page = {
    title: site.title || `${name}, ${role}`,
    description: stripMd(String(site.description || pitch)).slice(0, 300),
    pages: pageList.map((p: any) => `/${p.slug}/`),
    canonical: site.base_url ?? '',
    name, role, shortName, location, theme: theme(cfg), email,
    sameAs: [linkedin, github].filter(Boolean),
    resumeHref: pdfs.length ? pdfs[0][1] : RESUME_REPO_URL,
    resumeLabel: pdfs.length ? 'Resume (PDF)' : 'Resume',
  };
  return { P, page };
}
