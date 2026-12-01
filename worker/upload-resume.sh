#!/usr/bin/env bash
# Upload (or replace) the resume served at https://api.cybernaskar.com/resume.
# Usage: bash worker/upload-resume.sh path/to/resume.pdf
# Needs a Cloudflare API token with "Workers R2 Storage: Edit". In a Claude cloud session
# with the "cybernaskar" environment the token is injected automatically; elsewhere
# export CLOUDFLARE_API_TOKEN first.
set -euo pipefail

FILE="${1:?usage: upload-resume.sh path/to/resume.pdf}"
ACCOUNT_ID="ff41af6f2605716e415f3f6ddd2b98e6"
BUCKET="cybernaskar-public"
KEY="resume/Cyber_Naskar_Resume.pdf"
AUTH=()
if [ -n "${CLOUDFLARE_API_TOKEN:-}" ]; then AUTH=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"); fi

curl -sS -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/r2/buckets/$BUCKET/objects/$KEY" \
  "${AUTH[@]}" -H "Content-Type: application/pdf" --data-binary "@$FILE" |
  python3 -c "import sys,json; d=json.load(sys.stdin); print('uploaded' if d.get('success') else d.get('errors'))"
