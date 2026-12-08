#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

python -m venv .venv
.venv/bin/python -m pip install --disable-pip-version-check pip==26.3
.venv/bin/python -m pip install --disable-pip-version-check --build-constraint requirements-build.txt -r requirements-dev.txt
mise install --locked
mise exec --locked -- pnpm install --frozen-lockfile --ignore-scripts

# Run Playwright as the workspace user so its browser cache belongs to that user.
# --with-deps uses sudo for the Debian packages and refreshes the apt indexes.
.venv/bin/python -m playwright install --with-deps --only-shell chromium

# Playwright's bundled FFmpeg is not the CLI pair used by capture.py and browser.py.
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
    apt=(apt-get)
    if (( EUID != 0 )); then
        apt=(sudo -n apt-get)
    fi
    "${apt[@]}" install -y --no-install-recommends ffmpeg
fi
