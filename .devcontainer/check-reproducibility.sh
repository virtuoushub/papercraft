#!/usr/bin/env bash
# Compare two uncached image builds for the same platform and source revision.
set -euo pipefail

context=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
platform=${1:-linux/amd64}
SOURCE_DATE_EPOCH=$(git -C "$context" log -1 --format=%ct HEAD)
export SOURCE_DATE_EPOCH
metadata=$(mktemp -d)
trap 'rm -rf -- "$metadata"' EXIT

for run in 1 2; do
    docker buildx build --no-cache --platform "$platform" \
        --build-arg SOURCE_DATE_EPOCH \
        --provenance=false --sbom=false \
        --output type=image,push=false,store=false,rewrite-timestamp=true \
        --metadata-file "$metadata/$run.json" \
        --file "$context/Containerfile" "$context"
done

python3 - "$metadata/1.json" "$metadata/2.json" <<'PY'
import json
import sys
from pathlib import Path

first, second = [
    json.loads(Path(path).read_text())["containerimage.digest"]
    for path in sys.argv[1:]
]
if first != second:
    sys.exit(f"Image digests differ:\n  {first}\n  {second}")
print(f"Image digests match: {first}")
PY
