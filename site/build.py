#!/usr/bin/env python3
"""Build the portfolio site (Mix design: Game library + 16-bit accents) from the vchudaev_resume repo.

Usage:
    python3 build.py --resume /path/to/vchudaev_resume --out /path/to/dist [--cache DIR]

Output: index.html (from template.html), data.js (window.P, all content), app.js, img/, resume/.

What comes from the resume repo (the source of truth):
  - name, contacts, location, work authorization, relocation   (README tables)
  - role line, GitHub link, bullets for each game              (Resume_*.md)
  - skills, career path, education                             (README tables)
  - every screenshot, resized to web JPEGs                     (Showcase/)
  - resume PDF for download                                    (README "Full Resume")

What stays curated in content.toml: pitch, hero figures, game covers, galleries and
tags, the designer-tools blurbs and personal projects.

Needs Python 3.11+ (tomllib). Pillow is optional but strongly recommended
(without it, screenshots are copied at full size).
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import shutil
import sys
import tomllib
from pathlib import Path
from urllib.parse import quote, unquote

try:
    from PIL import Image, ImageOps
except ImportError:  # pragma: no cover
    Image = None

HERE = Path(__file__).resolve().parent
GITHUB_REPO_URL = "https://github.com/martycow/vchudaev_resume"


# ---------------------------------------------------------------- markdown helpers

def esc(s: str) -> str:
    return html.escape(s, quote=True)


def safe_url(url: str) -> str | None:
    url = url.strip().strip("<>")
    if re.match(r"^(https?://|mailto:)", url, re.I):
        return url
    return None


def inline_md(text: str, repo_link_base: str | None = None) -> str:
    """Tiny inline markdown: [text](url), <autolink>, **bold**, *italic*. Escapes everything else."""
    anchors: list[str] = []

    def keep(a: str) -> str:
        anchors.append(a)
        return f"\x00{len(anchors) - 1}\x00"

    def link(m):
        if m.group(1) is not None:
            label, url = m.group(1), m.group(2)
            good = safe_url(url)
            if not good and repo_link_base and not re.match(r"^\w+:", url):
                good = f"{repo_link_base}/{url}"
            return keep(f'<a href="{esc(good)}">{_emph(esc(label))}</a>' if good else _emph(esc(label)))
        if m.group(3):
            return keep(f'<a href="{esc(m.group(3))}">{esc(m.group(3))}</a>')
        return keep(f'<a href="mailto:{esc(m.group(4))}">{esc(m.group(4))}</a>')

    pattern = re.compile(r"\[([^\]]+)\]\(([^)]+)\)|<((?:https?://|mailto:)[^>]+)>|<([^@\s>]+@[^\s>]+)>")
    out = _emph(esc(pattern.sub(link, text)))
    return re.sub(r"\x00(\d+)\x00", lambda m: anchors[int(m.group(1))], out)


def _emph(s: str) -> str:
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<i>\1</i>", s)
    return s


def strip_md(text: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"<([^>]+)>", r"\1", text)
    return text.replace("**", "").replace("*", "").strip()


def md_sections(md: str) -> dict[str, str]:
    """Map every heading (any level, text stripped) to the text under it, up to the next heading."""
    sections, current, buf = {}, None, []
    for line in md.splitlines():
        m = re.match(r"^#{1,6}\s+(.*)$", line)
        if m:
            if current is not None:
                sections[current] = "\n".join(buf)
            current, buf = strip_md(m.group(1)).lower(), []
        else:
            buf.append(line)
    if current is not None:
        sections[current] = "\n".join(buf)
    return sections


def md_table(block: str) -> list[list[str]]:
    rows = []
    for line in block.splitlines():
        line = line.strip()
        if not line.startswith("|"):
            if rows:
                break
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if all(re.fullmatch(r":?-{2,}:?", c) for c in cells if c):
            continue
        rows.append(cells)
    return rows[1:] if rows else []  # drop header row


def kv_table(block: str) -> dict[str, str]:
    return {strip_md(r[0]).lower(): r[1] for r in md_table(block) if len(r) >= 2}


# ---------------------------------------------------------------- resume parsing

class Resume:
    def __init__(self, root: Path, resume_md_name: str):
        self.root = root
        self.readme = (root / "README.md").read_text(encoding="utf-8")
        self.sec = md_sections(self.readme)
        self.md = (root / resume_md_name).read_text(encoding="utf-8")

    def section(self, name: str) -> str:
        return self.sec.get(name.lower(), "")

    @property
    def primary(self):
        return kv_table(self.section("Primary Info"))

    @property
    def contact(self):
        return kv_table(self.section("Contact Info"))

    @property
    def prefs(self):
        return kv_table(self.section("Preferences"))

    def role_line(self) -> str:
        lines = [l.strip() for l in self.md.splitlines() if l.strip()]
        return strip_md(lines[1]) if len(lines) > 1 else ""

    def summary(self) -> str:
        m = re.search(r"\*\*SUMMARY\*\*\s*\n+(.+?)\n\s*\n", self.md, re.S)
        return m.group(1).strip() if m else ""

    def github_url(self) -> str | None:
        m = re.search(r"https://github\.com/[\w.-]+(?=\))", self.md)
        return m.group(0) if m else None

    def project_bullets(self, title: str) -> list[str]:
        lines = self.md.splitlines()
        for i, line in enumerate(lines):
            if line.strip().startswith(f"**{title}**"):
                bullets, started = [], False
                for nxt in lines[i + 1:]:
                    s = nxt.strip()
                    if s.startswith("* "):
                        bullets.append(s[2:].strip())
                        started = True
                    elif s == "" and not started:
                        continue
                    elif started and s == "":
                        continue
                    else:
                        break
                return bullets
        return []

    def skills(self) -> list[tuple[str, str]]:
        return [(strip_md(r[0]), r[1]) for r in md_table(self.section("Skills")) if len(r) >= 2]

    def experience(self) -> list[dict]:
        out = []
        for r in md_table(self.section("Experience")):
            r += [""] * (6 - len(r))
            out.append(dict(company=r[0], role=r[1], type=r[2], years=r[3], project=r[4], note=r[5]))
        return out

    def education(self) -> dict | None:
        block = self.section("Education")
        paras = [p.strip() for p in block.split("\n\n") if p.strip()]
        if len(paras) >= 3:
            return dict(degree=paras[0], school=paras[1], years=paras[2])
        return None

    def resume_pdfs(self) -> list[tuple[str, str]]:
        """(label, relative path) for each PDF in the Full Resume list."""
        out = []
        for line in self.section("Full Resume").splitlines():
            m = re.match(r"^\s*-\s*(.+?):\s*(.*)$", line)
            if not m:
                continue
            pdf = re.search(r"\[PDF\]\(([^)]+\.pdf)\)", m.group(2), re.I)
            if pdf:
                out.append((strip_md(m.group(1)), unquote(pdf.group(1))))
        return out

    def showcase_groups(self) -> list[tuple[str, list[tuple[str, str, str]]]]:
        """[(group, [(label, folder, note)])] from the README Showcase list, in order."""
        m = re.search(r"^## Showcase\s*$(.*?)(?=^## |\Z)", self.readme, re.S | re.M)
        groups, current = [], None
        for line in (m.group(1) if m else "").splitlines():
            h = re.match(r"^#{3,6}\s+(.*)$", line)
            if h:
                current = (strip_md(h.group(1)), [])
                groups.append(current)
                continue
            li = re.match(r"^\s*-\s*\[([^\]]+)\]\(([^)]+)\)\s*(.*)$", line)
            if li and current is not None:
                current[1].append((li.group(1), unquote(li.group(2)), strip_md(li.group(3)).strip("()")))
        return groups


# ---------------------------------------------------------------- images

IMG_EXT = {".png", ".jpg", ".jpeg", ".webp"}


class Images:
    def __init__(self, resume_root: Path, out: Path, cache: Path | None):
        self.root, self.out, self.cache = resume_root, out / "img", cache
        self.out.mkdir(parents=True, exist_ok=True)
        if cache:
            cache.mkdir(parents=True, exist_ok=True)
        self.done: dict[tuple[str, int], tuple[str, int, int]] = {}

    def get(self, rel: str, width: int) -> tuple[str, int, int]:
        """Return (web path, w, h) of a resized JPEG for a repo-relative image path."""
        key = (rel, width)
        if key in self.done:
            return self.done[key]
        src = self.root / rel
        if not src.is_file():
            raise FileNotFoundError(f"image not found in resume repo: {rel}")
        data = src.read_bytes()
        digest = hashlib.sha1(data + str(width).encode()).hexdigest()[:16]
        folder = re.sub(r"^\d{4}\s*-\s*", "", Path(rel).parent.name)
        slug = re.sub(r"[^a-z0-9]+", "-", f"{folder} {Path(rel).stem}".lower()).strip("-")[:60] or "img"
        name = f"{slug}-{digest}.jpg"
        dst = self.out / name
        cached = self.cache / name if self.cache else None
        if cached and cached.exists():
            shutil.copy2(cached, dst)
        elif Image is None:
            dst = self.out / f"{slug}-{digest}{src.suffix.lower()}"
            shutil.copy2(src, dst)
        else:
            with Image.open(src) as im:
                im = ImageOps.exif_transpose(im)
                if im.width > width:
                    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
                im = im.convert("RGB")
                im.save(dst, "JPEG", quality=82, optimize=True, progressive=True)
            if cached:
                shutil.copy2(dst, cached)
        w, h = self._size(dst)
        res = (f"img/{dst.name}", w, h)
        self.done[key] = res
        return res

    @staticmethod
    def _size(p: Path) -> tuple[int, int]:
        if Image is None:
            return (0, 0)
        with Image.open(p) as im:
            return im.size


# ---------------------------------------------------------------- data.js

def short_url(url: str) -> str:
    return re.sub(r"^(https?://)?(www\.)?", "", url).rstrip("/")


def build_data(cfg: dict, r: Resume, images: Images, out: Path) -> tuple[dict, dict]:
    """Return (P, page) where P becomes window.P in data.js and page fills template.html."""
    site = cfg["site"]
    primary, contact, prefs = r.primary, r.contact, r.prefs
    github = r.github_url()

    def img(rel: str, width: int = 1400) -> str:
        return images.get(rel, width)[0].removeprefix("img/")

    first = strip_md(primary.get("short name") or primary.get("first name", ""))
    last = strip_md(primary.get("last name", ""))
    name = site.get("display_name") or f"{first} {last}".strip()
    role = site.get("role") or r.role_line()
    pitch = strip_md(site.get("pitch") or r.summary())
    email = strip_md(contact.get("e-mail", ""))
    linkedin = strip_md(contact.get("linkedin", ""))
    location = strip_md(contact.get("location", ""))

    meta = [location] if location else []
    if prefs.get("preferred location"):
        meta.append("Prefers " + strip_md(prefs["preferred location"]))
    if prefs.get("relocation"):
        meta.append(strip_md(prefs["relocation"]))
    if strip_md(primary.get("authorized to work in the u.s.", "")).lower() == "yes":
        meta.append("Authorized to work in the U.S.")

    # Resume PDFs -> /resume/
    pdfs = []
    (out / "resume").mkdir(parents=True, exist_ok=True)
    for label, rel in r.resume_pdfs():
        src = r.root / rel
        if src.is_file():
            shutil.copy2(src, out / "resume" / src.name)
            pdfs.append((label, f"resume/{quote(src.name)}"))

    cases = []
    for c in cfg.get("games", []):
        bullets = c.get("bullets") or r.project_bullets(c.get("resume_project", c["title"]))
        bullets = bullets[: c.get("max_bullets", 4)]
        if not bullets:
            print(f"warning: no bullets for {c['title']}", file=sys.stderr)
        gal = [[img(g["image"]), esc(g["caption"])] for g in c.get("gallery", [])]
        if not gal and c.get("gallery_folder"):
            d = r.root / c["gallery_folder"]
            files = sorted(f for f in d.iterdir() if f.suffix.lower() in IMG_EXT)[: c.get("max_gallery", 6)]
            gal = [[img(str(f.relative_to(r.root))), esc(f.stem)] for f in files]
        cover = img(c["cover"])
        cases.append({
            "id": c["id"], "t": esc(c["title"]), "short": esc(c.get("short", c["title"])),
            "img": cover, "hero": img(c["hero"], 1800) if c.get("hero") else img(c["cover"], 1800),
            "tall": 1 if c.get("tall") else 0,
            "kind": esc(c["kind"]), "stat": esc(c["stat"]), "co": esc(c["company"]), "yr": esc(c["years"]),
            "li": [inline_md(x) for x in bullets],
            "gal": gal or [[cover, esc(c["title"])]],
            "link": [esc(c["link_label"]), c["link_url"]] if c.get("link_url") else None,
            "tags": [esc(t) for t in c.get("tags", [])],
        })

    tools = [{"t": esc(t["title"]), "img": img(t["image"], 900), "d": esc(t["text"])} for t in cfg.get("tools", [])]

    projects = []
    for p in cfg.get("projects", []):
        projects.append({
            "t": esc(p["title"]), "d": esc(p["text"]), "s": esc(p.get("stack", "")),
            "img": img(p["image"], 1200) if p.get("image") else None, "alt": esc(p.get("alt", p["title"])),
            "link": [esc(p["link_label"]), p["link_url"]] if p.get("link_url") else None,
        })

    skills = [[esc(k), strip_md(v)] for k, v in r.skills()]
    skills = [[k, ", ".join(esc(x.strip()) for x in v.split(","))] for k, v in skills]

    tl = []
    for e in r.experience():
        gap = not strip_md(e["role"])
        sub = " · ".join(x for x in (strip_md(e["role"]), strip_md(e["type"]).lower()) if x)
        what = inline_md(e["project"])
        if e["note"].strip():
            what += (" · " if what else "") + inline_md(e["note"])
        tl.append([esc(strip_md(e["years"])), esc(strip_md(e["company"])), esc(sub), "" if gap else what])
    edu = r.education()
    if edu:
        school = strip_md(edu["school"]).split(" (")[0]
        tl.append([esc(strip_md(edu["years"])), esc(school), esc(strip_md(edu["degree"])), ""])

    clist = []
    if email:
        clist.append(["Email", esc(email), f"mailto:{email}"])
    if linkedin:
        clist.append(["LinkedIn", esc(short_url(linkedin)), linkedin])
    if github:
        clist.append(["GitHub", esc(short_url(github)), github])
    if pdfs:
        clist.append(["Résumé PDF", esc(pdfs[0][0]), pdfs[0][1]])
    clist.append(["Resume repo", "vchudaev_resume on GitHub", GITHUB_REPO_URL])

    P = {"name": esc(name), "short_name": esc(first or name.split()[0]), "role": esc(role), "pitch": pitch, "meta": [esc(m) for m in meta],
         "figs": [[esc(f["value"]), esc(f["label"])] for f in cfg.get("figures", [])],
         "cases": cases, "tools": tools, "projects": projects, "skills": skills, "tl": tl, "contact": clist}

    resume_cta = (f'<a class="btn w" href="{esc(pdfs[0][1])}">Résumé (PDF)</a>' if pdfs
                  else f'<a class="btn w" href="{GITHUB_REPO_URL}">Resume</a>')
    page = {
        "title": esc(site.get("title") or f"{name} · {role}"),
        "description": esc(pitch[:300]),
        "canonical": esc(site.get("base_url", "")),
        "name": esc(name), "role": esc(role), "short_name": esc(first or name.split()[0]),
        "resume_cta": resume_cta,
        "footer_location": esc(f" · {location}") if location else "",
    }
    return P, page


# ---------------------------------------------------------------- main

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--resume", required=True, type=Path, help="checkout of vchudaev_resume")
    ap.add_argument("--out", required=True, type=Path, help="output folder (created; must be empty or absent)")
    ap.add_argument("--config", type=Path, default=HERE / "content.toml")
    ap.add_argument("--cache", type=Path, default=None, help="folder that keeps resized images between builds")
    a = ap.parse_args()

    if a.out.exists() and any(a.out.iterdir()):
        print(f"error: output folder is not empty: {a.out}", file=sys.stderr)
        return 2
    a.out.mkdir(parents=True, exist_ok=True)
    if Image is None:
        print("warning: Pillow missing, copying screenshots at full size (apt install python3-pil)", file=sys.stderr)

    cfg = tomllib.loads(a.config.read_text(encoding="utf-8"))
    resume = Resume(a.resume, cfg["site"].get("resume_md", "Resume_Gameplay_Engineer.md"))
    images = Images(a.resume, a.out, a.cache)

    P, values = build_data(cfg, resume, images, a.out)
    data_js = "// Generated by build.py from the vchudaev_resume repo and content.toml. Do not edit.\n"
    data_js += "window.P=" + json.dumps(P, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";\n"
    (a.out / "data.js").write_text(data_js, encoding="utf-8")

    tpl = (HERE / "template.html").read_text(encoding="utf-8")

    def sub(m):
        k = m.group(1)
        if k not in values:
            raise KeyError(f"template placeholder without a value: {k}")
        return values[k]

    page = re.sub(r"\{\{\s*(\w+)\s*\}\}", sub, tpl)
    (a.out / "index.html").write_text(page, encoding="utf-8")
    for extra in ("favicon.svg", "robots.txt", "app.js"):
        if (HERE / "static" / extra).exists():
            shutil.copy2(HERE / "static" / extra, a.out / extra)
    print(f"built {a.out} ({len(page)//1024} KB html, {len(list((a.out/'img').iterdir()))} images)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
