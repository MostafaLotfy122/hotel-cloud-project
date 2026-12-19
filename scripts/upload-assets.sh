#!/bin/bash
# Bonus: upload room images to the private S3 assets bucket (served via /assets/ through the VPC endpoint).
set -eu
REGION=us-east-1
ACCT=$(aws sts get-caller-identity --query Account --output text)
B="hotel-assets-$ACCT-$REGION"
DIR="${1:?usage: upload-assets.sh <folder with standard.jpg deluxe.jpg suite.jpg>}"
for t in standard deluxe suite; do aws s3 cp "$DIR/$t.jpg" "s3://$B/rooms/$t.jpg" --content-type image/jpeg; done
aws s3 ls "s3://$B/rooms/"
