// Builds everything the page needs from content.toml + the resume repo (ported from the old build.py).
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'smol-toml';
import { esc, inlineMd, stripMd } from './md';
import { RESUME_DIR, RESUME_REPO_URL, Resume } from './resume';
import { folderImages, img } from './images';

const shortUrl = (url: string) => url.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/$/, '');

export async function buildData() {
  const cfg: any = parse(fs.readFileSync(path.resolve('src/content.toml'), 'utf8'));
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
    .map(([label, rel]) => [label, `resume/${encodeURIComponent(path.basename(rel))}`] as const);

  const cases: any[] = [];
  for (const c of cfg.games ?? []) {
    let bullets: string[] = c.bullets ?? r.projectBullets(c.resume_project ?? c.title);
    bullets = bullets.slice(0, c.max_bullets ?? 4);
    if (!bullets.length) console.warn(`warning: no bullets for ${c.title}`);
    let gal: string[][] = [];
    for (const g of c.gallery ?? []) gal.push([await img(g.image), esc(g.caption)]);
    if (!gal.length && c.gallery_folder) {
      for (const f of folderImages(c.gallery_folder).slice(0, c.max_gallery ?? 6))
        gal.push([await img(f), esc(path.parse(f).name)]);
    }
    const cover = await img(c.cover);
    cases.push({
      id: c.id, t: esc(c.title), short: esc(c.short ?? c.title),
      img: cover, hero: await img(c.hero ?? c.cover, 1800), tall: c.tall ? 1 : 0,
      kind: esc(c.kind), stat: esc(c.stat), co: esc(c.company), yr: esc(c.years),
      li: bullets.map((x) => inlineMd(x)),
      gal: gal.length ? gal : [[cover, esc(c.title)]],
      link: c.link_url ? [esc(c.link_label), c.link_url] : null,
      tags: (c.tags ?? []).map(esc),
    });
  }

  const tools: any[] = [];
  for (const t of cfg.tools ?? []) tools.push({ t: esc(t.title), img: await img(t.image, 900), d: esc(t.text) });

  const projects: any[] = [];
  for (const p of cfg.projects ?? []) {
    projects.push({
      t: esc(p.title), d: esc(p.text), s: esc(p.stack ?? ''),
      img: p.image ? await img(p.image, 1200) : null, alt: esc(p.alt ?? p.title),
      link: p.link_url ? [esc(p.link_label), p.link_url] : null,
    });
  }

  const skills = r.skills().map(([k, v]) => [esc(k), stripMd(v).split(',').map((x) => esc(x.trim())).join(', ')]);

  const tl = r.experience().map((e) => {
    const gap = !stripMd(e.role);
    const sub = [stripMd(e.role), stripMd(e.type).toLowerCase()].filter(Boolean).join(' · ');
    let what = inlineMd(e.project);
    if (e.note.trim()) what += (what ? ' · ' : '') + inlineMd(e.note);
    return [esc(stripMd(e.years)), esc(stripMd(e.company)), esc(sub), gap ? '' : what];
  });
  const edu = r.education();
  if (edu) tl.push([esc(stripMd(edu.years)), esc(stripMd(edu.school).split(' (')[0]), esc(stripMd(edu.degree)), '']);

  const clist: string[][] = [];
  if (email) clist.push(['Email', esc(email), `mailto:${email}`]);
  if (linkedin) clist.push(['LinkedIn', esc(shortUrl(linkedin)), linkedin]);
  if (github) clist.push(['GitHub', esc(shortUrl(github)), github]);
  if (pdfs.length) clist.push(['Resume PDF', esc(pdfs[0][0]), pdfs[0][1]]);
  clist.push(['Resume repo', 'vchudaev_resume on GitHub', RESUME_REPO_URL]);

  const shortName = first || name.split(' ')[0];
  const P = {
    name: esc(name), short_name: esc(shortName), role: esc(role), pitch, meta: meta.map(esc),
    figs: (cfg.figures ?? []).map((f: any) => [esc(f.value), esc(f.label)]),
    cases, tools, projects, skills, tl, contact: clist,
  };
  const page = {
    title: site.title || `${name} · ${role}`,
    description: pitch.slice(0, 300),
    canonical: site.base_url ?? '',
    name, role, shortName, location,
    resumeHref: pdfs.length ? pdfs[0][1] : RESUME_REPO_URL,
    resumeLabel: pdfs.length ? 'Resume (PDF)' : 'Resume',
  };
  return { P, page };
}
