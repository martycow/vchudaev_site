---
category: tech
owner: marty
created_at: 2026-12-06
last_verified: 2026-12-06
source_of_truth: how the site is built, published to the deploy branch and served from the Raspberry Pi
guard: none
---

# vchudaev_site

My personal portfolio website

The site is built with [Astro](https://astro.build) from two public repos. GitHub Actions builds it, and a Raspberry Pi serves it through Cloudflare Tunnel:

| Repo                                | Holds                                                                      |
|-------------------------------------|----------------------------------------------------------------------------|
| `martycow/vchudaev_site` (this one) | Astro source (`src/`), curated content (`src/content.toml`), CI, Pi deploy scripts |
| `martycow/vchudaev_resume`          | Resume content: README tables, resume `.md`, PDFs, `Showcase/` screenshots (source of truth) |

```
push to vchudaev_resume ──(repository_dispatch, or the 30-min schedule)──┐
push to vchudaev_site main ───────────────────────────────────────────────┤
                                                                          v
                        GitHub Actions: astro build ─> branch "deploy" (static files only)
                                                                          │
                                  Pi timer (5 min) ─> deploy.sh ─> /srv/portfolio/releases/<new>
                                                                          │ atomic symlink swap
                                                                          v
visitor ─> Cloudflare ─> cloudflared (on Pi) ─> nginx 127.0.0.1:8080 ─> /srv/portfolio/current
```

## Why this design

1. **Pull, not push.** The Pi asks GitHub for changes. GitHub never reaches the home network, and no SSH keys for the Pi live in GitHub.
2. **No build on the Pi.** The Pi only copies ready HTML from the `deploy` branch: no Python, no Node. It clones anonymously because the repo is public.
3. **No self-hosted runner.** A runner on a public repo would let anyone's pull request run code on the Pi.
4. **Safe deploys.** Each build goes into its own folder. The live site switches only if the build succeeds. The last 5 builds stay for rollback.
5. **Tunnel.** `cloudflared` makes an outbound connection to Cloudflare. nginx listens only on `127.0.0.1`.

## Build locally

Needs Node 22+. The resume repo must be checked out next to this one (or set `RESUME_DIR`).

```bash
npm ci
npm run dev                                   # http://localhost:4321, live reload
RESUME_DIR=~/vchudaev_resume npm run build    # static files in dist/
```

Resized screenshots are kept in `.cache/img/` between builds.

## Instant rebuild on resume push (optional)

Without this, resume changes reach the site within about 30 minutes (scheduled run).

1. Create a fine-grained token: repository `vchudaev_site` only, permission **Contents: Read and write**.
2. In `vchudaev_resume` → Settings → Secrets → Actions, add it as `SITE_DISPATCH_TOKEN`.
3. The `notify-site` workflow in `vchudaev_resume` then starts a build on every push.

## Move the Pi to the new deploy (one time)

```bash
cd /var/lib/portfolio/site-repo/deploy   # the old deploy.sh keeps this copy up to date
sudo ./install.sh                     # installs the new deploy.sh, keeps your env file
                                      # your old /etc/portfolio/portfolio.env keeps working (DEPLOY_BRANCH defaults to "deploy")
sudo systemctl start portfolio-deploy.service && journalctl -u portfolio-deploy -n 20
```
