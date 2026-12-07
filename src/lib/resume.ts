// Reads the vchudaev_resume repo (the source of truth). Path: env RESUME_DIR, default ../vchudaev_resume.
import fs from 'node:fs';
import path from 'node:path';
import { kvTable, mdSections, mdTable, stripMd } from './md';

export const RESUME_DIR = path.resolve(process.env.RESUME_DIR ?? '../vchudaev_resume');
export const RESUME_REPO_URL = 'https://github.com/martycow/vchudaev_resume';

export class Resume {
  readonly readme: string;
  readonly md: string;
  private sec: Map<string, string>;

  constructor(readonly root: string, resumeMd: string) {
    this.readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
    this.sec = mdSections(this.readme);
    this.md = fs.readFileSync(path.join(root, resumeMd), 'utf8');
  }

  section(name: string): string {
    return this.sec.get(name.toLowerCase()) ?? '';
  }
  get primary() { return kvTable(this.section('Primary Info')); }
  get contact() { return kvTable(this.section('Contact Info')); }
  get prefs() { return kvTable(this.section('Preferences')); }

  roleLine(): string {
    const lines = this.md.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines.length > 1 ? stripMd(lines[1]) : '';
  }

  summary(): string {
    const m = this.md.match(/\*\*SUMMARY\*\*\s*\n+([\s\S]+?)\n\s*\n/);
    return m ? m[1].trim() : '';
  }

  githubUrl(): string | null {
    const m = this.md.match(/https:\/\/github\.com\/[\w.-]+(?=\))/);
    return m ? m[0] : null;
  }

  projectBullets(title: string): string[] {
    const lines = this.md.split(/\r?\n/);
    const i = lines.findIndex((l) => l.trim().startsWith(`**${title}**`));
    if (i < 0) return [];
    const bullets: string[] = [];
    for (const next of lines.slice(i + 1)) {
      const s = next.trim();
      if (s.startsWith('* ')) bullets.push(s.slice(2).trim());
      else if (s === '') continue;
      else break;
    }
    return bullets;
  }

  skills(): [string, string][] {
    return mdTable(this.section('Skills')).filter((r) => r.length >= 2).map((r) => [stripMd(r[0]), r[1]]);
  }

  experience() {
    return mdTable(this.section('Experience')).map((r) => {
      const [company = '', role = '', type = '', years = '', project = '', note = ''] = r;
      return { company, role, type, years, project, note };
    });
  }

  education() {
    const paras = this.section('Education').split('\n\n').map((p) => p.trim()).filter(Boolean);
    return paras.length >= 3 ? { degree: paras[0], school: paras[1], years: paras[2] } : null;
  }

  /** [label, repo-relative path] for each PDF in the "Full Resumes" (or older "Full Resume") list. */
  resumePdfs(): [string, string][] {
    const out: [string, string][] = [];
    const list = this.section('Full Resumes') || this.section('Full Resume');
    for (const line of list.split(/\r?\n/)) {
      const m = line.match(/^\s*-\s*(.+?):\s*(.*)$/);
      const pdf = m?.[2].match(/\[PDF\]\(([^)]+\.pdf)\)/i);
      if (m && pdf) out.push([stripMd(m[1]), decodeURIComponent(pdf[1])]);
    }
    return out;
  }
}
