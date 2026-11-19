#!/usr/bin/env bash
# Linux launcher: opens Forkcast in your default browser.
DIR="$(cd "$(dirname "$0")" && pwd)"
URL="file://$DIR/app/index.html"
if command -v xdg-open >/dev/null; then xdg-open "$URL"
elif command -v sensible-browser >/dev/null; then sensible-browser "$URL"
else echo "Open this in your browser: $URL"; fi
