#!/usr/bin/env bash
# Builds dist/Forkcast/ (app + launchers) and dist/Forkcast.zip
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=dist/Forkcast
rm -rf dist && mkdir -p "$OUT/app"
cp -r index.html css js "$OUT/app/"
cp README.md "$OUT/README.md"

cat > "$OUT/Forkcast.sh" <<'L'
#!/usr/bin/env bash
# Linux launcher: opens Forkcast in your default browser.
DIR="$(cd "$(dirname "$0")" && pwd)"
URL="file://$DIR/app/index.html"
if command -v xdg-open >/dev/null; then xdg-open "$URL"
elif command -v sensible-browser >/dev/null; then sensible-browser "$URL"
else echo "Open this in your browser: $URL"; fi
L
cat > "$OUT/Forkcast.command" <<'L'
#!/usr/bin/env bash
# macOS launcher (double-click in Finder): opens Forkcast in your default browser.
open "$(cd "$(dirname "$0")" && pwd)/app/index.html"
L
cat > "$OUT/Forkcast.bat" <<'L'
@echo off
rem Windows launcher (double-click): opens Forkcast in your default browser.
start "" "%~dp0app\index.html"
L
chmod +x "$OUT/Forkcast.sh" "$OUT/Forkcast.command"
(cd dist && zip -qr Forkcast.zip Forkcast)
echo "Built $OUT and dist/Forkcast.zip"
