#!/usr/bin/env bash
# macOS launcher (double-click in Finder): opens Forkcast in your default browser.
open "$(cd "$(dirname "$0")" && pwd)/app/index.html"
