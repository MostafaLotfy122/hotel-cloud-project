#!/bin/bash
# Runs ON the API server (sent by GitHub Actions through SSM Run Command).
# Builds the API container and swaps it in; rolls back if the health check fails.
set -euo pipefail
VERSION="$1"; REGION="$2"; PROJECT="${3:-hotel}"
HERE="$(cd "$(dirname "$0")" && pwd)"

getp() { aws ssm get-parameter --region "$REGION" --name "$1" --query Parameter.Value --output text; }
gets() { aws secretsmanager get-secret-value --region "$REGION" --secret-id "$1" --query SecretString --output text; }

DB_HOST=$(getp "/$PROJECT/db/endpoint")
DB_JSON=$(gets "$(getp "/$PROJECT/db/secret-arn")")
DB_USER=$(echo "$DB_JSON" | jq -r .username)
DB_PASSWORD=$(echo "$DB_JSON" | jq -r .password)

umask 077
mkdir -p /opt/hotel
cat > /opt/hotel/api.env <<ENV
DB_HOST=$DB_HOST
DB_PORT=5432
DB_NAME=hotel
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_SSL=true
ADMIN_KEY=$(gets "$PROJECT/app/admin-key")
TOKEN_KEY=$(gets "$PROJECT/app/token-key")
OTA_KEYS=$(gets "$PROJECT/app/ota-partner-key")
APP_VERSION=$VERSION
ENV

docker build -q -t "hotel-api:$VERSION" "$HERE/server"
PREVIOUS=$(cat /opt/hotel/current-version 2>/dev/null || true)

run() {
  docker rm -f hotel-api >/dev/null 2>&1 || true
  docker run -d --name hotel-api --restart unless-stopped -p 3000:3000 \
    --env-file /opt/hotel/api.env --memory 400m \
    --log-driver awslogs --log-opt awslogs-region="$REGION" \
    --log-opt awslogs-group="/$PROJECT/api" --log-opt awslogs-stream="api-$(hostname)" \
    "hotel-api:$1" >/dev/null
}

healthy() { for _ in $(seq 1 30); do curl -fsS http://127.0.0.1:3000/health && return 0; sleep 2; done; return 1; }

run "$VERSION"
if healthy; then
  echo "$VERSION" > /opt/hotel/current-version
  echo; echo "API $VERSION deployed"
  docker image prune -af --filter "until=72h" >/dev/null || true
else
  echo "Health check failed for $VERSION"; docker logs --tail 40 hotel-api || true
  if [ -n "$PREVIOUS" ]; then echo "Rolling back to $PREVIOUS"; run "$PREVIOUS"; healthy || true; fi
  exit 1
fi
