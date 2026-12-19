#!/bin/bash
# Run ON the Jump Server. Proves the Jump Server is the controlled path to the
# internal API and the database.  Usage: bash verify-connectivity.sh
set -u
REGION=us-east-1
getp() { aws ssm get-parameter --region $REGION --name "$1" --query Parameter.Value --output text; }
API=$(getp /hotel/api/private-ip); DB=$(getp /hotel/db/endpoint)
echo "== Jump -> API ($API:3000)";   nc -zv -w3 "$API" 3000; curl -s "http://$API:3000/health"; echo
echo "== Jump -> DB  ($DB:5432)";    nc -zv -w3 "$DB" 5432
echo "== Jump -> DB query (DBA only - needs secretsmanager permission on this instance role)"
SECRET=$(aws secretsmanager get-secret-value --region $REGION --secret-id "$(getp /hotel/db/secret-arn)" --query SecretString --output text)
export PGPASSWORD=$(echo "$SECRET" | jq -r .password)
psql "host=$DB user=$(echo "$SECRET" | jq -r .username) dbname=hotel sslmode=require" -c \
 "SELECT h.name, count(r.*) AS rooms FROM hotels h JOIN rooms r ON r.hotel_id=h.id GROUP BY h.name;" \
 -c "SELECT count(*) AS bookings FROM bookings;" -c "SELECT conname FROM pg_constraint WHERE conname='no_double_booking';"
