#!/bin/sh
set -eu

SITE_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
SITE_PORT=${SITE_PORT:-8124}

if ! command -v python3 >/dev/null 2>&1; then
  printf '%s\n' 'Python 3 is required to run this site locally.' >&2
  exit 1
fi

cd "$SITE_DIR"
python3 - <<'PY'
import json
import os
from pathlib import Path
import sys

key = os.environ.get("YANDEX_MAPS_API_KEY", "").strip()
env_file = Path(".env")
if not key and env_file.exists():
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].lstrip()
        name, separator, value = line.partition("=")
        if separator and name.strip() == "YANDEX_MAPS_API_KEY":
            key = value.strip()
            if len(key) >= 2 and key[0] == key[-1] and key[0] in "\"'":
                key = key[1:-1]
            break

if not key:
    print("YANDEX_MAPS_API_KEY is missing. Add it to site/.env or the environment.", file=sys.stderr)
    sys.exit(1)

Path("config.js").write_text(
    "window.TREE_MAP_CONFIG = { yandexApiKey: " + json.dumps(key) + " };\n",
    encoding="utf-8",
)
PY
printf 'Serving site at http://127.0.0.1:%s/ (press Ctrl+C to stop)\n' "$SITE_PORT"
exec python3 -m http.server "$SITE_PORT" --bind 127.0.0.1
