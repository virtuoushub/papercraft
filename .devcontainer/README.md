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
