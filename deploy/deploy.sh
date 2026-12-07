#!/usr/bin/env bash
# Pull the built site from the "deploy" branch (made by GitHub Actions) and switch the live site atomically.
# No build on the Pi: no Python, no Node. Run by portfolio-deploy.service every 5 minutes.
# Manual run:  sudo -u portfolio /opt/portfolio/deploy.sh [--force]
set -euo pipefail

ENV_FILE=${PORTFOLIO_ENV:-/etc/portfolio/portfolio.env}
# shellcheck disable=SC1090
[[ -f "$ENV_FILE" ]] && source "$ENV_FILE"

SITE_REPO=${SITE_REPO:-https://github.com/martycow/vchudaev_site.git}
DEPLOY_BRANCH=${DEPLOY_BRANCH:-deploy}
STATE_DIR=${STATE_DIR:-/var/lib/portfolio}
WEB_DIR=${WEB_DIR:-/srv/portfolio}
KEEP_RELEASES=${KEEP_RELEASES:-5}
FORCE=0; [[ "${1:-}" == "--force" ]] && FORCE=1

log() { echo "[portfolio] $*"; }

mkdir -p "$STATE_DIR" "$WEB_DIR/releases"
exec 9>"$STATE_DIR/deploy.lock"
flock -n 9 || { log "another deploy is running, skipping"; exit 0; }

src="$STATE_DIR/built"
if [[ ! -d "$src/.git" ]]; then
  git clone --quiet --depth 1 --branch "$DEPLOY_BRANCH" "$SITE_REPO" "$src"
else
  git -C "$src" fetch --quiet --depth 1 origin "$DEPLOY_BRANCH"
  git -C "$src" reset --quiet --hard FETCH_HEAD
  git -C "$src" clean --quiet -fdx
fi
rev=$(git -C "$src" rev-parse HEAD)

if [[ $FORCE -eq 0 && -f "$STATE_DIR/last-deploy" && "$(cat "$STATE_DIR/last-deploy")" == "$rev" && -e "$WEB_DIR/current" ]]; then
  exit 0   # nothing changed
fi

# Sanity check before going live.
if [[ ! -s "$src/index.html" ]] || ! grep -q "</html>" "$src/index.html"; then
  log "deploy branch looks broken ($rev), keeping the current site"
  exit 1
fi

release="$WEB_DIR/releases/$(date -u +%Y%m%dT%H%M%SZ)-${rev:0:7}"
log "copying $rev to $release"
mkdir -p "$release"
git -C "$src" archive HEAD | tar -x -C "$release"

# Atomic switch: make a new symlink, then rename it over "current".
ln -sfn "$release" "$WEB_DIR/current.tmp"
mv -Tf "$WEB_DIR/current.tmp" "$WEB_DIR/current"
printf '%s\n' "$rev" > "$STATE_DIR/last-deploy"
log "live: $release ($(cat "$release/.build-info" 2>/dev/null || echo "$rev"))"

# Keep the newest N releases.
mapfile -t old < <(ls -1dt "$WEB_DIR"/releases/*/ 2>/dev/null | tail -n +$((KEEP_RELEASES + 1)))
for d in "${old[@]}"; do
  [[ "$(readlink -f "$d")" == "$(readlink -f "$WEB_DIR/current")" ]] && continue
  rm -rf -- "${d%/}"
done
