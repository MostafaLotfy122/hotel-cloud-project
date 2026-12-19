#!/bin/bash
# Removes every temporary resource and prints proof that nothing is left.
# Run in CloudShell as the admin user. Keeps the budget stack (delete it last if wanted).
set -u
REGION=us-east-1; P=hotel
ACCT=$(aws sts get-caller-identity --query Account --output text)

empty() { # delete every object version so the bucket can be removed
  local b="$1"
  aws s3api head-bucket --bucket "$b" 2>/dev/null || return 0
  aws s3 rm "s3://$b" --recursive --only-show-errors
  python3 - "$b" <<'PY'
import boto3, sys
b = boto3.resource("s3").Bucket(sys.argv[1]); b.object_versions.delete()
PY
}
empty "$P-artifacts-$ACCT-$REGION"
empty "$P-assets-$ACCT-$REGION"

for s in $P-alert-lambda $P-github-oidc $P-iam-team $P-infra; do
  if aws cloudformation describe-stacks --region $REGION --stack-name "$s" >/dev/null 2>&1; then
    echo "Deleting stack $s ..."
    aws cloudformation delete-stack --region $REGION --stack-name "$s"
    aws cloudformation wait stack-delete-complete --region $REGION --stack-name "$s" && echo "  $s deleted"
  fi
done

echo "== Cloudflare origin parameters and prefix list (Lab 7 setup)"
for prm in /$P/cloudflare/origin-cert /$P/cloudflare/origin-key /$P/cloudflare/origin-secret /$P/cloudflare/tunnel-token; do
  aws ssm delete-parameter --region $REGION --name "$prm" 2>/dev/null && echo "deleted $prm"
done
for pl in $(aws ec2 describe-managed-prefix-lists --region $REGION --filters Name=prefix-list-name,Values=$P-cloudflare-v4 --query 'PrefixLists[].PrefixListId' --output text); do
  aws ec2 delete-managed-prefix-list --region $REGION --prefix-list-id "$pl" >/dev/null && echo "deleted prefix list $pl"
done

echo "== Manual snapshots left behind by tests"
for snap in $(aws rds describe-db-snapshots --region $REGION --snapshot-type manual --query "DBSnapshots[?starts_with(DBSnapshotIdentifier,'iam-test')].DBSnapshotIdentifier" --output text); do
  aws rds delete-db-snapshot --region $REGION --db-snapshot-identifier "$snap" >/dev/null && echo "deleted $snap"
done

echo; echo "===== PROOF OF CLEAN-UP ====="
echo "EC2 instances (Project=$P, not terminated):"
aws ec2 describe-instances --region $REGION --filters Name=tag:Project,Values=$P Name=instance-state-name,Values=pending,running,stopping,stopped --query 'Reservations[].Instances[].InstanceId' --output text
echo "RDS instances:";    aws rds describe-db-instances --region $REGION --query "DBInstances[?starts_with(DBInstanceIdentifier,'$P')].DBInstanceIdentifier" --output text
echo "NAT gateways:";     aws ec2 describe-nat-gateways --region $REGION --filter Name=tag:Project,Values=$P Name=state,Values=available,pending --query 'NatGateways[].NatGatewayId' --output text
echo "Elastic IPs:";      aws ec2 describe-addresses --region $REGION --filters Name=tag:Project,Values=$P --query 'Addresses[].PublicIp' --output text
echo "S3 buckets:";       aws s3 ls | grep "$P-" || true
echo "Prefix lists:";     aws ec2 describe-managed-prefix-lists --region $REGION --filters Name=prefix-list-name,Values=$P-cloudflare-v4 --query 'PrefixLists[].PrefixListId' --output text
echo "Stacks:";           aws cloudformation list-stacks --region $REGION --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE DELETE_FAILED --query "StackSummaries[?starts_with(StackName,'$P')].StackName" --output text
echo "Tagged resources:"; aws resourcegroupstaggingapi get-resources --region $REGION --tag-filters Key=Project,Values=$P --query 'ResourceTagMappingList[].ResourceARN' --output text
echo "(Empty lists above = everything is cleaned up. Tagging API can lag a few minutes.)"
