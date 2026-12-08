#!/usr/bin/env bash
# Compare two uncached image builds for the same platform and source revision.
set -euo pipefail

repo=$(git -C "$(dirname -- "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)
platform=${1:-linux/amd64}

# The classic Docker image exporter silently ignores rewrite-timestamp.
# Require a standalone BuildKit builder so the check uses its image exporter.
builder_args=()
if [[ -n ${BUILDX_BUILDER:-} ]]; then
    builder_args+=("$BUILDX_BUILDER")
fi
builder_info=$(docker buildx inspect "${builder_args[@]}")
builder=$(awk '$1 == "Name:" { print $2; exit }' <<< "$builder_info")
driver=$(awk '$1 == "Driver:" { print $2; exit }' <<< "$builder_info")
case "$driver" in
    docker-container|remote|kubernetes) ;;
    *)
        printf 'Builder %s (driver: %s) is not supported for this check.\n' "$builder" "$driver" >&2
        printf '%s\n' 'Use a standalone BuildKit builder, for example:' \
            '  docker buildx create --name papercraft-repro --driver docker-container' \
            '  BUILDX_BUILDER=papercraft-repro bash .devcontainer/check-reproducibility.sh' >&2
        exit 1
        ;;
esac

revision=$(git -C "$repo" rev-parse HEAD)
SOURCE_DATE_EPOCH=$(git -C "$repo" show -s --format=%ct "$revision")
export SOURCE_DATE_EPOCH
metadata=$(mktemp -d)
trap 'rm -rf -- "$metadata"' EXIT

# Build only committed inputs from the same revision that supplied the epoch.
git -C "$repo" archive "$revision" .devcontainer | tar -xf - -C "$metadata"
context="$metadata/.devcontainer"
printf 'Building %s at SOURCE_DATE_EPOCH=%s (%s)\n' "$revision" "$SOURCE_DATE_EPOCH" "$platform"

for run in 1 2; do
    docker buildx build --builder "$builder" --no-cache --platform "$platform" \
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
