#!/usr/bin/env bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js LTS from https://nodejs.org first."; exit 1; }
[ -d node_modules ] || npm install --omit=dev
echo "SKK Mining Portal: open http://localhost:3000"
node --no-warnings=ExperimentalWarning server.js
