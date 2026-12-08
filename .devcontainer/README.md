# Dev container

The editor uses `devcontainer.json` to build `Containerfile`. To check that two
uncached builds produce the same image digest, commit your build inputs and run:

```sh
bash .devcontainer/check-reproducibility.sh
```

The check requires Docker Buildx, BuildKit 0.13 or newer, and Python 3 on the
host. It defaults to `linux/amd64`; pass a platform as the first argument to
check a different one. It archives `.devcontainer` from `HEAD` (ignoring local
edits) and exports that same commit's Unix timestamp as
[`SOURCE_DATE_EPOCH`](https://reproducible-builds.org/specs/source-date-epoch/).
BuildKit uses the epoch for image metadata and clamps newer layer file timestamps
with `rewrite-timestamp=true`. The check compares image digests without provenance
or SBOM attestations. A normal editor rebuild doesn't pass the epoch or enable
layer timestamp rewriting.

Git LFS is baked into the image from Debian's `3.6.1-1+deb13u1` package.
The build verifies a separate SHA-256 hash for `amd64` and `arm64` before
extracting the binary from [Debian Snapshot](https://snapshot.debian.org/).
The dependency lock is independent of `SOURCE_DATE_EPOCH`: changing the source
commit does not select newer packages, and no live apt index is consulted.
To initialize hooks in an existing checkout, run `git lfs install --local`.
