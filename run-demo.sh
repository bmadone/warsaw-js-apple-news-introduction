#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

PORT="${PORT:-4141}"

# Reuse a server that is already listening (e.g. from `npm start` in another
# tab) instead of failing with EADDRINUSE.
if curl -sf -o /dev/null "http://localhost:$PORT/api/theme"; then
  echo "Using the content server already running on port $PORT."
else
  node server.js &
  SERVER_PID=$!
  trap 'kill $SERVER_PID 2>/dev/null || true' EXIT

  for _ in $(seq 1 40); do
    curl -sf -o /dev/null "http://localhost:$PORT/api/theme" && break
    sleep 0.1
  done
fi

node clients/apple-news/render.js
node clients/web/render.js

echo
echo "Done. Generated files:"
echo "  output/apple-news/article.json  (open with: open -a \"News Preview\" output/apple-news/article.json)"
echo "  output/web/index.html"
echo
echo "For the web version, serve it over HTTP — some embeds (YouTube) refuse a file:// origin:"
echo "  node preview-web.js   ->  http://localhost:4142"
