#!/bin/bash
# Runs ON the web server (sent by GitHub Actions through SSM Run Command).
set -euo pipefail
VERSION="$1"; REGION="$2"; PROJECT="${3:-hotel}"
HERE="$(cd "$(dirname "$0")" && pwd)"
getp() { aws ssm get-parameter --region "$REGION" --name "$1" --query Parameter.Value --output text; }

API_IP=$(getp "/$PROJECT/api/private-ip")
ASSETS_HOST="$(getp "/$PROJECT/assets/bucket").s3.$REGION.amazonaws.com"

getsecure() { aws ssm get-parameter --region "$REGION" --name "$1" --with-decryption --query Parameter.Value --output text 2>/dev/null; }

SITE=/opt/hotel/web/$VERSION          # public web root
CONF=/opt/hotel/web-conf/$VERSION     # nginx config (holds the origin secret) - never inside the web root
mkdir -p "$SITE" "$CONF"; chmod 700 "$CONF"
cp -r "$HERE/client/." "$SITE/"
rm -f "$SITE/nginx.conf"

# Lab 7 step 4: Cloudflare Origin CA certificate for TLS Full (strict), stored as SecureString parameters.
CERTS=/opt/hotel/certs; mkdir -p "$CERTS"; : > "$CONF/tls.inc"
if CERT=$(getsecure "/$PROJECT/cloudflare/origin-cert") && KEY=$(getsecure "/$PROJECT/cloudflare/origin-key"); then
  (umask 077; printf '%s\n' "$CERT" > "$CERTS/origin.pem"; printf '%s\n' "$KEY" > "$CERTS/origin.key")
  printf 'listen 443 ssl;\nssl_certificate /etc/nginx/certs/origin.pem;\nssl_certificate_key /etc/nginx/certs/origin.key;\nssl_protocols TLSv1.2 TLSv1.3;\n' > "$CONF/tls.inc"
  echo "HTTPS 443 enabled with the Cloudflare Origin certificate"
fi

# Lab 7 step 10c: only requests carrying our zone's X-Origin-Secret header are served on 443.
NEED=0; SECRET=unset
if S=$(getsecure "/$PROJECT/cloudflare/origin-secret"); then NEED=1; SECRET="$S"; echo "X-Origin-Secret check enabled"; fi

sed -e "s/API_UPSTREAM/$API_IP/g" -e "s/ASSETS_BUCKET_HOST/$ASSETS_HOST/g" \
    -e "s/NEED_SECRET/$NEED/g" -e "s/ORIGIN_SECRET/$SECRET/g" "$HERE/client/nginx.conf" > "$CONF/nginx.conf"

docker rm -f hotel-web >/dev/null 2>&1 || true
docker run -d --name hotel-web --restart unless-stopped -p 80:80 -p 443:443 --memory 128m \
  -v "$SITE:/usr/share/nginx/html:ro" \
  -v "$CONF/nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
  -v "$CONF/tls.inc:/etc/nginx/tls.inc:ro" \
  -v "$CERTS:/etc/nginx/certs:ro" \
  --log-driver awslogs --log-opt awslogs-region="$REGION" \
  --log-opt awslogs-group="/$PROJECT/web" --log-opt awslogs-stream="web-$(hostname)" \
  nginx:1.29-alpine >/dev/null

# Optional Cloudflare Tunnel agent: only runs if a tunnel token parameter exists (not used in the Lab 7 setup).
if TOKEN=$(aws ssm get-parameter --region "$REGION" --name "/$PROJECT/cloudflare/tunnel-token" --with-decryption --query Parameter.Value --output text 2>/dev/null); then
  if ! docker ps --format '{{.Names}}' | grep -q '^cloudflared$'; then
    docker run -d --name cloudflared --restart unless-stopped --network host \
      cloudflare/cloudflared:latest tunnel --no-autoupdate run --token "$TOKEN" >/dev/null
    echo "Cloudflare Tunnel agent started"
  fi
fi

ok=0
for _ in $(seq 1 15); do curl -fsS http://127.0.0.1/nginx-health >/dev/null && curl -fsS http://127.0.0.1/health && { ok=1; break; }; sleep 2; done
[ "$ok" = 1 ] || { docker logs --tail 40 hotel-web; exit 1; }
echo; echo "Web $VERSION deployed - running post-deploy smoke test through Nginx -> API -> RDS"

# Post-deploy smoke test on the real stack (read-only checks), inside a throwaway Node container.
docker run --rm --network host -e BASE_URL=http://127.0.0.1 -e FULL=false \
  -v "$HERE/smoke.test.js:/t/smoke.test.js:ro" node:20-alpine node --test /t/smoke.test.js
