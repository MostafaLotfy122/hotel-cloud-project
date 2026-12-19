#!/bin/bash
# Run in AWS CloudShell while signed in as a team member (no access keys needed).
# Prints ALLOWED / DENIED for each check so you can screenshot both outcomes.
#   bash iam-tests.sh frontend|backend|dba
set -u
ROLE="${1:?usage: iam-tests.sh frontend|backend|dba}"
REGION="${AWS_REGION:-us-east-1}"; P=hotel
ACCT=$(aws sts get-caller-identity --query Account --output text)
echo "Signed in as: $(aws sts get-caller-identity --query Arn --output text)"
id_of() { aws ec2 describe-instances --region "$REGION" --filters "Name=tag:Role,Values=$1" "Name=tag:Project,Values=$P" "Name=instance-state-name,Values=running,stopped" --query 'Reservations[0].Instances[0].InstanceId' --output text; }
WEB=$(id_of frontend); API=$(id_of backend); JUMP=$(id_of jump)
ASSETS="$P-assets-$ACCT-$REGION"; ARTIFACTS="$P-artifacts-$ACCT-$REGION"
DB="$P-reservations-db"

check() { # label, command...
  local label="$1"; shift
  if out=$("$@" 2>&1); then echo "ALLOWED  | $label"; else
    if grep -qiE "AccessDenied|UnauthorizedOperation|not authorized" <<<"$out"; then echo "DENIED   | $label"; else echo "ERROR    | $label: ${out:0:120}"; fi
  fi
}
# --dry-run lets EC2 check permissions without actually rebooting anything
reboot() { aws ec2 reboot-instances --region "$REGION" --instance-ids "$1" --dry-run 2>&1 | grep -q DryRunOperation && return 0 || { aws ec2 reboot-instances --region "$REGION" --instance-ids "$1" --dry-run; return 1; }; }

echo "--- $ROLE ---"
check "Reboot WEB server (frontend)"  reboot "$WEB"
check "Reboot API server (backend)"   reboot "$API"
check "Reboot JUMP server (dba)"      reboot "$JUMP"
check "List website assets bucket"    aws s3 ls "s3://$ASSETS"
check "List release artifacts bucket" aws s3 ls "s3://$ARTIFACTS"
check "Read DB master secret"         aws secretsmanager describe-secret --region "$REGION" --secret-id "$(aws rds describe-db-instances --region "$REGION" --db-instance-identifier $DB --query 'DBInstances[0].MasterUserSecret.SecretArn' --output text 2>/dev/null || echo none)"
check "Create DB snapshot (dry name)" aws rds create-db-snapshot --region "$REGION" --db-instance-identifier "$DB" --db-snapshot-identifier "iam-test-$ROLE-$(date +%s)"
check "Read web logs"                 aws logs filter-log-events --region "$REGION" --log-group-name /$P/web --limit 1
check "Read API logs"                 aws logs filter-log-events --region "$REGION" --log-group-name /$P/api --limit 1
check "Create an IAM user"            aws iam create-user --user-name should-not-work
echo "Note: a DBA 'Create DB snapshot' ALLOWED result creates a real snapshot - delete it in cleanup."
