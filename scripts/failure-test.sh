#!/bin/bash
# Design-for-failure evidence. Run in CloudShell as the admin (or backend user for step 1).
#  1. Kill the API container -> Docker restart policy brings it back.
#  2. Reboot the database -> API returns 503 "degraded" then recovers automatically.
set -u
REGION=us-east-1
URL="${1:?usage: failure-test.sh <base-url>}"
API=$(aws ec2 describe-instances --region $REGION --filters Name=tag:Role,Values=backend Name=instance-state-name,Values=running --query 'Reservations[0].Instances[0].InstanceId' --output text)

echo "== 1. Crash the API process"
aws ssm send-command --region $REGION --instance-ids "$API" --document-name AWS-RunShellScript \
  --parameters 'commands=["docker kill --signal KILL hotel-api; sleep 8; docker ps --filter name=hotel-api --format \"{{.Names}} {{.Status}}\""]' \
  --query Command.CommandId --output text
for i in $(seq 1 12); do printf "%s " "$(date +%T)"; curl -s -o /dev/null -w "%{http_code}\n" "$URL/health"; sleep 2; done

echo "== 2. Reboot the database"
aws rds reboot-db-instance --region $REGION --db-instance-identifier hotel-reservations-db --query DBInstance.DBInstanceStatus --output text
for i in $(seq 1 40); do printf "%s " "$(date +%T)"; curl -s "$URL/health"; echo; sleep 5; done
