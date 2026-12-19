#!/bin/bash
# Used by GitHub Actions: run a deploy command on every server with a given Role tag
# through SSM Run Command (no SSH keys, no open ports), then wait for the result.
set -euo pipefail
ROLE="$1"; BUNDLE="$2"; SCRIPT="$3"
: "${BUCKET:?}" "${VERSION:?}" "${AWS_REGION:?}" "${PROJECT:=hotel}"

CMD="set -e; D=/opt/hotel/deploy/$VERSION-$ROLE; rm -rf \$D; mkdir -p \$D; cd \$D; \
aws s3 cp s3://$BUCKET/releases/$VERSION/$BUNDLE . --region $AWS_REGION --only-show-errors; \
tar xzf $BUNDLE; bash $SCRIPT $VERSION $AWS_REGION $PROJECT"

PARAMS=$(jq -n --arg c "$CMD" '{commands: [$c], executionTimeout: ["900"]}')
ID=$(aws ssm send-command --document-name AWS-RunShellScript \
  --targets "Key=tag:Role,Values=$ROLE" "Key=tag:Project,Values=$PROJECT" \
  --parameters "$PARAMS" --comment "deploy $VERSION to $ROLE" \
  --query Command.CommandId --output text)
echo "SSM command $ID sent to role=$ROLE"

for _ in $(seq 1 90); do
  STATUS=$(aws ssm list-commands --command-id "$ID" --query 'Commands[0].Status' --output text)
  case "$STATUS" in
    Success) break ;;
    Failed|Cancelled|TimedOut) break ;;
    *) sleep 10 ;;
  esac
done
aws ssm list-command-invocations --command-id "$ID" --details \
  --query 'CommandInvocations[].{instance:InstanceId,status:Status,output:CommandPlugins[0].Output}' --output text
echo "Final status: $STATUS"
[ "$STATUS" = "Success" ]
