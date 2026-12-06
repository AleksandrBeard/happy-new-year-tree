#!/bin/sh
set -eu

SITE_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
SITE_PORT=${SITE_PORT:-8124}

if ! command -v python3 >/dev/null 2>&1; then
  printf '%s\n' 'Python 3 is required to run this site locally.' >&2
  exit 1
fi

cd "$SITE_DIR"
printf 'Serving site at http://127.0.0.1:%s/ (press Ctrl+C to stop)\n' "$SITE_PORT"
exec python3 -m http.server "$SITE_PORT" --bind 127.0.0.1
