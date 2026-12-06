#!/usr/bin/env bash
# One-time setup on the Raspberry Pi. Run from the deploy/ folder:  sudo ./install.sh
# Installs nginx, git and Pillow from apt, creates a "portfolio" system user,
# copies the configs into place and starts the 5-minute timer.
# It does NOT touch Cloudflare; see DEPLOY.ru.md step 6 for the tunnel.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "run with sudo"; exit 1; }
cd "$(dirname "$0")"

apt-get update
apt-get install -y nginx git python3 python3-pil

id portfolio >/dev/null 2>&1 || useradd --system --home-dir /var/lib/portfolio --create-home --shell /usr/sbin/nologin portfolio
install -d -o portfolio -g portfolio -m 755 /var/lib/portfolio /srv/portfolio /srv/portfolio/releases
install -d -m 755 /opt/portfolio /etc/portfolio

install -m 755 deploy.sh /opt/portfolio/deploy.sh
[[ -f /etc/portfolio/portfolio.env ]] || install -m 644 portfolio.env.example /etc/portfolio/portfolio.env

install -m 644 systemd/portfolio-deploy.service systemd/portfolio-deploy.timer /etc/systemd/system/
install -m 644 nginx/portfolio.conf /etc/nginx/sites-available/portfolio
ln -sfn /etc/nginx/sites-available/portfolio /etc/nginx/sites-enabled/portfolio
nginx -t
systemctl reload nginx || systemctl restart nginx

systemctl daemon-reload
echo
echo "Next: check /etc/portfolio/portfolio.env (SITE_REPO / RESUME_REPO), then:"
echo "  sudo systemctl start portfolio-deploy.service && journalctl -u portfolio-deploy -n 30"
echo "  sudo systemctl enable --now portfolio-deploy.timer"
echo "  curl -sI http://127.0.0.1:8080/"
