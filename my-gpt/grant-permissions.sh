#!/bin/bash
set -e

SA="serviceAccount:364633978668-compute@developer.gserviceaccount.com"
PROJECT="hjd-dev-hub-ca"

ROLES=(
  "roles/artifactregistry.writer"
  "roles/logging.logWriter"
  "roles/run.admin"
  "roles/secretmanager.secretAccessor"
  "roles/iam.serviceAccountUser"
  "roles/aiplatform.user"
  "roles/ml.developer"
)

for ROLE in "${ROLES[@]}"; do
  echo "Granting $ROLE..."
  gcloud projects add-iam-policy-binding "$PROJECT" --member="$SA" --role="$ROLE" --quiet
done

echo "Done! All permissions granted."
