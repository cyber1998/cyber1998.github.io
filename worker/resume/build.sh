#!/usr/bin/env bash
# Build the resume PDF from resume.html, and with --upload replace the one served at
# https://api.cybernaskar.com/resume (uses worker/upload-resume.sh).
# Needs Node with Playwright and Chromium (preinstalled in Claude cloud sessions).
set -euo pipefail
cd "$(dirname "$0")"
OUT="$PWD/Cyber_Naskar_Resume.pdf"
NODE_PATH="$(npm root -g)" node build.cjs "$OUT"
if [ "${1:-}" = "--upload" ]; then bash ../upload-resume.sh "$OUT"; fi
