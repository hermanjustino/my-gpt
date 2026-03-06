#!/bin/bash
# Usage: bash create-secrets.sh
# Before running, set these environment variables:
#   export GOOGLE_CLIENT_ID="..."
#   export GOOGLE_CLIENT_SECRET="..."
#   export NEXTAUTH_SECRET="..."
set -e

if [[ -z "$GOOGLE_CLIENT_ID" || -z "$GOOGLE_CLIENT_SECRET" || -z "$NEXTAUTH_SECRET" ]]; then
  echo "ERROR: Required environment variables are not set."
  echo "Please export GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and NEXTAUTH_SECRET before running."
  exit 1
fi

PROJECT="hjd-dev-hub-ca"

for SECRET in my-gpt-google-client-id my-gpt-google-client-secret my-gpt-nextauth-secret; do
  if gcloud secrets describe "$SECRET" --project="$PROJECT" &>/dev/null; then
    echo "Deleting existing secret: $SECRET"
    gcloud secrets delete "$SECRET" --project="$PROJECT" --quiet
  fi
done

echo -n "$GOOGLE_CLIENT_ID" > /tmp/s1.txt
echo -n "$GOOGLE_CLIENT_SECRET" > /tmp/s2.txt
echo -n "$NEXTAUTH_SECRET" > /tmp/s3.txt

gcloud secrets create my-gpt-google-client-id --data-file=/tmp/s1.txt --project="$PROJECT"
gcloud secrets create my-gpt-google-client-secret --data-file=/tmp/s2.txt --project="$PROJECT"
gcloud secrets create my-gpt-nextauth-secret --data-file=/tmp/s3.txt --project="$PROJECT"

rm /tmp/s1.txt /tmp/s2.txt /tmp/s3.txt

echo "Done! All secrets created."
