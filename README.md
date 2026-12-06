# vchudaev_site

My personal portfolio website

The site is built from two public repos and served from a Raspberry Pi through Cloudflare Tunnel:

| Repo                                | Holds                                                                      |
|-------------------------------------|----------------------------------------------------------------------------|
| `martycow/vchudaev_site` (this one) | Site source: layout, script, curated content, build and deploy scripts     |
| `martycow/vchudaev_resume`          | Résumé content: README tables, résumé `.md`, PDFs, `Showcase/` screenshots |

The Pi checks both repos every 5 minutes. When either has a new commit, it rebuilds the site and switches to the new version in one step. No router ports are opened.

```
push to vchudaev_resume ─┐
                         ├─> Pi timer (5 min) ─> deploy.sh ─> build.py ─> /srv/portfolio/releases/<new>
push to vchudaev_site ───┘                                                      │ atomic symlink swap
                                                                                 v
visitor ─> Cloudflare ─> cloudflared (on Pi) ─> nginx 127.0.0.1:8080 ─> /srv/portfolio/current
```

## Why this design

1. **Pull, not push.** The Pi asks GitHub for changes. GitHub never reaches the home network, and no SSH keys or secrets live in GitHub.
2. **No tokens.** Both repos are public, so the Pi clones them anonymously.
3. **No self-hosted runner.** A runner on a public repo would let anyone's pull request run code on the Pi.
4. **Safe deploys.** Each build goes into its own folder. The live site switches only if the build succeeds. The last 5 builds stay for rollback.
5. **Tunnel.** `cloudflared` makes an outbound connection to Cloudflare. nginx listens only on `127.0.0.1`.

## Build locally

```bash
python3 -m venv .venv && .venv/bin/pip install pillow
rm -rf /tmp/portfolio && .venv/bin/python site/build.py --resume ~/vchudaev_resume --out /tmp/portfolio
open /tmp/portfolio/index.html
```
