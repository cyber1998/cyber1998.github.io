#!/usr/bin/env bash
# Build and upload the cyber-portfolio-ai Worker, keeping its existing bindings
# (AI, AI_GATEWAY_ID, CLOUDFLARE_ACCOUNT_ID, CHAT_RATE_LIMITER, secrets CF_AIG_TOKEN,
# HISTORY_SIGNING_KEY, DEBUG_TOKEN)
# and binds the R2 bucket cybernaskar-public as FILES (serves /resume) and the D1 database
# cyber-chat-log as CHAT_LOG (chat log, see src/log.ts).
# Needs a Cloudflare API token with Workers Scripts: Edit. In a Claude cloud session
# with the "cybernaskar" environment the token is injected automatically; elsewhere
# export CLOUDFLARE_API_TOKEN first.
set -euo pipefail
cd "$(dirname "$0")"

ACCOUNT_ID="ff41af6f2605716e415f3f6ddd2b98e6"
SCRIPT="cyber-portfolio-ai"
API="https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/workers/scripts/$SCRIPT"
AUTH=()
if [ -n "${CLOUDFLARE_API_TOKEN:-}" ]; then AUTH=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"); fi

[ -d node_modules ] || npm install --silent
npm run build --silent

META=$(mktemp)
trap 'rm -f "$META"' EXIT
cat > "$META" <<'JSON'
{"main_module":"index.js","compatibility_date":"2026-08-08",
 "bindings":[{"type":"r2_bucket","name":"FILES","bucket_name":"cybernaskar-public"},
             {"type":"d1","name":"CHAT_LOG","id":"1d60a462-a0ee-4ac5-b2ff-d1ec0f671112"}],
 "keep_bindings":["ai","plain_text","secret_text","ratelimit"]}
JSON

curl -sS -X PUT "$API" "${AUTH[@]}" \
  -F "metadata=@$META;type=application/json" \
  -F "index.js=@dist/index.js;type=application/javascript+module" |
  python3 -c "import sys,json; d=json.load(sys.stdin); print('deployed' if d['success'] else d['errors'])"

# Cron trigger: every 5 minutes; the Worker refreshes the prompt cache every 55 minutes and
# prunes the chat log once a day (see scheduled() in src/index.ts).
curl -sS -X PUT "$API/schedules" "${AUTH[@]}" -H "Content-Type: application/json" \
  -d '[{"cron":"*/5 * * * *"}]' |
  python3 -c "import sys,json; d=json.load(sys.stdin); print('schedule:', [s['cron'] for s in d['result']['schedules']] if d['success'] else d['errors'])"

curl -sS "$API/settings" "${AUTH[@]}" |
  python3 -c "import sys,json; print('bindings:', ', '.join(b['name'] for b in json.load(sys.stdin)['result']['bindings']))"
