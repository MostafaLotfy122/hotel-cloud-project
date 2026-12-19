#!/bin/bash
# Removes every temporary resource and prints proof that nothing is left.
# Run in CloudShell as the admin user. Works for both the CloudFormation build and the
# by-hand console build. Keeps the budget (delete it last if wanted).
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

# ---------------------------------------------------------------------------
# Resources built BY HAND in the console (Milestone 2 manual build).
# Same order as the labs' clean-up: servers and DB first, then NAT, then the network.
# ---------------------------------------------------------------------------
echo "== Servers (tag Project=$P)"
IDS=$(aws ec2 describe-instances --region $REGION --filters Name=tag:Project,Values=$P Name=instance-state-name,Values=pending,running,stopping,stopped --query 'Reservations[].Instances[].InstanceId' --output text)
if [ -n "$IDS" ]; then
  aws ec2 terminate-instances --region $REGION --instance-ids $IDS >/dev/null && echo "terminating $IDS"
fi
echo "== Database"
if aws rds describe-db-instances --region $REGION --db-instance-identifier $P-reservations-db >/dev/null 2>&1; then
  aws rds delete-db-instance --region $REGION --db-instance-identifier $P-reservations-db --skip-final-snapshot --delete-automated-backups >/dev/null && echo "deleting $P-reservations-db (5-10 min)"
  aws rds wait db-instance-deleted --region $REGION --db-instance-identifier $P-reservations-db
fi
[ -n "$IDS" ] && aws ec2 wait instance-terminated --region $REGION --instance-ids $IDS
aws rds delete-db-subnet-group --region $REGION --db-subnet-group-name $P-db-subnets 2>/dev/null && echo "deleted DB subnet group"

VPC=$(aws ec2 describe-vpcs --region $REGION --filters Name=tag:Name,Values=$P-vpc --query 'Vpcs[0].VpcId' --output text)
if [ "$VPC" != "None" ] && [ -n "$VPC" ]; then
  echo "== Network $VPC"
  NAT_EIPS=$(aws ec2 describe-nat-gateways --region $REGION --filter Name=vpc-id,Values=$VPC --query 'NatGateways[].NatGatewayAddresses[].AllocationId' --output text)
  for n in $(aws ec2 describe-nat-gateways --region $REGION --filter Name=vpc-id,Values=$VPC Name=state,Values=available,pending --query 'NatGateways[].NatGatewayId' --output text); do
    aws ec2 delete-nat-gateway --region $REGION --nat-gateway-id $n >/dev/null && echo "deleting NAT $n"
    aws ec2 wait nat-gateway-deleted --region $REGION --nat-gateway-ids $n
  done
  for e in $(aws ec2 describe-vpc-endpoints --region $REGION --filters Name=vpc-id,Values=$VPC --query 'VpcEndpoints[].VpcEndpointId' --output text); do
    aws ec2 delete-vpc-endpoints --region $REGION --vpc-endpoint-ids $e >/dev/null && echo "deleted endpoint $e"
  done
  # Security groups point at each other: remove their rules first, then the groups
  SGS=$(aws ec2 describe-security-groups --region $REGION --filters Name=vpc-id,Values=$VPC --query "SecurityGroups[?GroupName!='default'].GroupId" --output text)
  for g in $SGS; do
    R=$(aws ec2 describe-security-group-rules --region $REGION --filters Name=group-id,Values=$g --query 'SecurityGroupRules[?!IsEgress].SecurityGroupRuleId' --output text)
    [ -n "$R" ] && aws ec2 revoke-security-group-ingress --region $REGION --group-id $g --security-group-rule-ids $R >/dev/null
  done
  for g in $SGS; do aws ec2 delete-security-group --region $REGION --group-id $g && echo "deleted SG $g"; done
  for sn in $(aws ec2 describe-subnets --region $REGION --filters Name=vpc-id,Values=$VPC --query 'Subnets[].SubnetId' --output text); do
    aws ec2 delete-subnet --region $REGION --subnet-id $sn && echo "deleted subnet $sn"
  done
  for rt in $(aws ec2 describe-route-tables --region $REGION --filters Name=vpc-id,Values=$VPC --query 'RouteTables[?!(Associations[?Main])].RouteTableId' --output text); do
    aws ec2 delete-route-table --region $REGION --route-table-id $rt && echo "deleted route table $rt"
  done
  for ig in $(aws ec2 describe-internet-gateways --region $REGION --filters Name=attachment.vpc-id,Values=$VPC --query 'InternetGateways[].InternetGatewayId' --output text); do
    aws ec2 detach-internet-gateway --region $REGION --internet-gateway-id $ig --vpc-id $VPC
    aws ec2 delete-internet-gateway --region $REGION --internet-gateway-id $ig && echo "deleted IGW $ig"
  done
  aws ec2 delete-vpc --region $REGION --vpc-id $VPC && echo "deleted VPC $VPC"
fi
echo "== The NAT gateway's Elastic IP"
for a in ${NAT_EIPS:-}; do
  aws ec2 release-address --region $REGION --allocation-id $a && echo "released $a"
done

echo "== Secrets, parameters, logs, alarms, alerts, dashboard"
for sec in $P/app/admin-key $P/app/token-key $P/app/ota-partner-key; do
  aws secretsmanager delete-secret --region $REGION --secret-id $sec --force-delete-without-recovery >/dev/null 2>&1 && echo "deleted secret $sec"
done
for prm in $(aws ssm describe-parameters --region $REGION --parameter-filters Key=Name,Option=BeginsWith,Values=/$P/ --query 'Parameters[].Name' --output text); do
  aws ssm delete-parameter --region $REGION --name $prm && echo "deleted $prm"
done
for lg in /$P/api /$P/web; do aws logs delete-log-group --region $REGION --log-group-name $lg 2>/dev/null && echo "deleted log group $lg"; done
AL=$(aws cloudwatch describe-alarms --region $REGION --alarm-name-prefix $P- --query 'MetricAlarms[].AlarmName' --output text)
[ -n "$AL" ] && aws cloudwatch delete-alarms --region $REGION --alarm-names $AL && echo "deleted alarms $AL"
aws cloudwatch delete-dashboards --region $REGION --dashboard-names $P-reservations 2>/dev/null && echo "deleted dashboard"
aws sns delete-topic --region $REGION --topic-arn arn:aws:sns:$REGION:$ACCT:$P-alerts 2>/dev/null && echo "deleted SNS topic"

echo "== IAM roles and team users made by hand"
for r in $P-api-role $P-web-role $P-jump-role $P-github-deploy; do
  aws iam get-role --role-name $r >/dev/null 2>&1 || continue
  for ip in $(aws iam list-instance-profiles-for-role --role-name $r --query 'InstanceProfiles[].InstanceProfileName' --output text); do
    aws iam remove-role-from-instance-profile --instance-profile-name $ip --role-name $r
    aws iam delete-instance-profile --instance-profile-name $ip
  done
  for pa in $(aws iam list-attached-role-policies --role-name $r --query 'AttachedPolicies[].PolicyArn' --output text); do aws iam detach-role-policy --role-name $r --policy-arn $pa; done
  for pn in $(aws iam list-role-policies --role-name $r --query 'PolicyNames' --output text); do aws iam delete-role-policy --role-name $r --policy-name $pn; done
  aws iam delete-role --role-name $r && echo "deleted role $r"
done
aws iam delete-open-id-connect-provider --open-id-connect-provider-arn arn:aws:iam::$ACCT:oidc-provider/token.actions.githubusercontent.com 2>/dev/null && echo "deleted GitHub OIDC provider"
for u in frontend-dev backend-dev db-admin mostafa.lotfy filopater.nabil shaden.ibrahim; do
  aws iam get-user --user-name $u >/dev/null 2>&1 || continue
  for g in $(aws iam list-groups-for-user --user-name $u --query 'Groups[].GroupName' --output text); do aws iam remove-user-from-group --user-name $u --group-name $g; done
  for m in $(aws iam list-mfa-devices --user-name $u --query 'MFADevices[].SerialNumber' --output text); do aws iam deactivate-mfa-device --user-name $u --serial-number $m; aws iam delete-virtual-mfa-device --serial-number $m; done
  aws iam delete-login-profile --user-name $u 2>/dev/null
  for k in $(aws iam list-access-keys --user-name $u --query 'AccessKeyMetadata[].AccessKeyId' --output text); do aws iam delete-access-key --user-name $u --access-key-id $k; done
  aws iam delete-user --user-name $u && echo "deleted user $u"
done
for g in $P-frontend-developers $P-backend-devops $P-database-admins; do
  aws iam get-group --group-name $g >/dev/null 2>&1 || continue
  for pa in $(aws iam list-attached-group-policies --group-name $g --query 'AttachedPolicies[].PolicyArn' --output text); do aws iam detach-group-policy --group-name $g --policy-arn $pa; done
  for pn in $(aws iam list-group-policies --group-name $g --query 'PolicyNames' --output text); do aws iam delete-group-policy --group-name $g --policy-name $pn; done
  aws iam delete-group --group-name $g && echo "deleted group $g"
done
aws iam delete-policy --policy-arn arn:aws:iam::$ACCT:policy/$P-team-baseline 2>/dev/null && echo "deleted policy $P-team-baseline"
for b in $P-artifacts-$ACCT-$REGION $P-assets-$ACCT-$REGION; do
  aws s3api delete-bucket --bucket $b 2>/dev/null && echo "deleted bucket $b"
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
