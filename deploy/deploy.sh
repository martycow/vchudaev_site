#!/usr/bin/env bash
# Pull the latest site + resume repos, rebuild if anything changed, and switch the live site atomically.
# Run by portfolio-deploy.service every 5 minutes. Manual run:  sudo -u portfolio /opt/portfolio/deploy.sh [--force]
set -euo pipefail

ENV_FILE=${PORTFOLIO_ENV:-/etc/portfolio/portfolio.env}
# shellcheck disable=SC1090
[[ -f "$ENV_FILE" ]] && source "$ENV_FILE"

: "${RESUME_REPO:?set RESUME_REPO in $ENV_FILE}"
RESUME_BRANCH=${RESUME_BRANCH:-main}
SITE_REPO=${SITE_REPO:-}
SITE_BRANCH=${SITE_BRANCH:-main}
SITE_SUBDIR=${SITE_SUBDIR:-site}
STATE_DIR=${STATE_DIR:-/var/lib/portfolio}
WEB_DIR=${WEB_DIR:-/srv/portfolio}
KEEP_RELEASES=${KEEP_RELEASES:-5}
FORCE=0; [[ "${1:-}" == "--force" ]] && FORCE=1

log() { echo "[portfolio] $*"; }

mkdir -p "$STATE_DIR" "$WEB_DIR/releases"
exec 9>"$STATE_DIR/deploy.lock"
flock -n 9 || { log "another deploy is running, skipping"; exit 0; }

# Clone once, then fetch only the tip of the branch. Returns the commit hash on stdout.
sync_repo() {
  local url=$1 branch=$2 dir=$3
  if [[ ! -d "$dir/.git" ]]; then
    git clone --quiet --depth 1 --branch "$branch" "$url" "$dir" >&2
  else
    git -C "$dir" fetch --quiet --depth 1 origin "$branch" >&2
    git -C "$dir" reset --quiet --hard FETCH_HEAD >&2
    git -C "$dir" clean --quiet -fdx >&2
  fi
  git -C "$dir" rev-parse HEAD
}

resume_rev=$(sync_repo "$RESUME_REPO" "$RESUME_BRANCH" "$STATE_DIR/resume")
if [[ -n "$SITE_REPO" ]]; then
  site_rev=$(sync_repo "$SITE_REPO" "$SITE_BRANCH" "$STATE_DIR/site-repo")
  site_dir="$STATE_DIR/site-repo/$SITE_SUBDIR"
else
  site_rev=$resume_rev
  site_dir="$STATE_DIR/resume/$SITE_SUBDIR"
fi
[[ -f "$site_dir/build.py" ]] || { log "no build.py in $site_dir"; exit 1; }

stamp="$resume_rev:$site_rev"
if [[ $FORCE -eq 0 && -f "$STATE_DIR/last-build" && "$(cat "$STATE_DIR/last-build")" == "$stamp" && -e "$WEB_DIR/current" ]]; then
  exit 0   # nothing changed
fi

release="$WEB_DIR/releases/$(date -u +%Y%m%dT%H%M%SZ)-${resume_rev:0:7}-${site_rev:0:7}"
log "building $release"
python3 -I "$site_dir/build.py" --resume "$STATE_DIR/resume" --out "$release" --cache "$STATE_DIR/img-cache"

# Sanity check before going live.
if [[ ! -s "$release/index.html" ]] || ! grep -q "</html>" "$release/index.html"; then
  log "build output looks broken, keeping the current site"
  rm -rf -- "$release"
  exit 1
fi
printf '%s\n' "$stamp" > "$release/.build-info"

# Atomic switch: make a new symlink, then rename it over "current".
ln -sfn "$release" "$WEB_DIR/current.tmp"
mv -Tf "$WEB_DIR/current.tmp" "$WEB_DIR/current"
printf '%s\n' "$stamp" > "$STATE_DIR/last-build"
log "live: $release"

# Keep the newest N releases.
mapfile -t old < <(ls -1dt "$WEB_DIR"/releases/*/ 2>/dev/null | tail -n +$((KEEP_RELEASES + 1)))
for d in "${old[@]}"; do
  [[ "$(readlink -f "$d")" == "$(readlink -f "$WEB_DIR/current")" ]] && continue
  rm -rf -- "${d%/}"
done
