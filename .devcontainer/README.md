# Dev container

The editor uses `devcontainer.json` to build `Containerfile`. To check that two
uncached builds produce the same image digest, run from a clean checkout:

```sh
bash .devcontainer/check-reproducibility.sh
```

The check requires Docker Buildx, BuildKit 0.13 or newer, and Python 3 on the
host. It defaults to `linux/amd64`; pass a platform as the first argument to
check a different one. It derives `SOURCE_DATE_EPOCH` from `HEAD`, clamps layer
file timestamps, and compares image digests without provenance or SBOM
attestations. This is a separate check; a normal editor rebuild doesn't set the
epoch or enable timestamp rewriting.

Git LFS is baked into the image from Debian's `3.6.1-1+deb13u1` package.
The build verifies a separate SHA-256 hash for `amd64` and `arm64` before
extracting the binary; it does not consult a live apt index. If Debian drops
that package from its mirror, the build fails rather than silently upgrading.
To initialize hooks in an existing checkout, run `git lfs install --local`.
