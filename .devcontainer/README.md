# Dev container

The editor uses `devcontainer.json` to build `Containerfile`. To check that two
uncached builds produce the same image digest, commit your build inputs and run:

```sh
docker buildx create --name papercraft-repro --driver docker-container
BUILDX_BUILDER=papercraft-repro bash .devcontainer/check-reproducibility.sh
```

Create the builder once and reuse it for later checks. The check requires
Docker Buildx, Python 3 on the host, and standalone BuildKit 0.13 or newer
(`docker-container`, `remote`, or `kubernetes` driver). It rejects the `docker`
driver because its classic image exporter silently ignores timestamp rewriting.
It defaults to `linux/amd64`; pass a platform as the first argument to
check a different one. It archives `.devcontainer` from `HEAD` (ignoring local
edits) and exports that same commit's Unix timestamp as
[`SOURCE_DATE_EPOCH`](https://reproducible-builds.org/specs/source-date-epoch/).
BuildKit uses the epoch for image metadata and clamps newer layer file timestamps
with `rewrite-timestamp=true`. The check compares image digests without provenance
or SBOM attestations. A normal editor rebuild doesn't pass the epoch or enable
layer timestamp rewriting.

### Verified reproducibility

At commit `526feefb5f2a0d8f846ca8b3cc27ecdf1017aa0d` on `linux/amd64`
(`SOURCE_DATE_EPOCH=1796698401`), two uncached builds on Docker Engine 28.5.2's
classic `overlay2` image store produced different image IDs. The classic exporter
ignored `rewrite-timestamp=true`. Repeating the check with the `docker-container`
driver and BuildKit v0.35.1 logged timestamp rewriting in both builds and
produced the same image manifest digest:

```text
sha256:c28300a39759609d1119970ed3cf067672e003883f8b63a155f3361e916b41b4
```

Git LFS is baked into the image from Debian's `3.6.1-1+deb13u1` package.
The build verifies a separate SHA-256 hash for `amd64` and `arm64` before
extracting the binary from [Debian Snapshot](https://snapshot.debian.org/).
The dependency lock is independent of `SOURCE_DATE_EPOCH`: changing the source
commit does not select newer packages, and no live apt index is consulted.
To initialize hooks in an existing checkout, run `git lfs install --local`.

## Workspace dev dependencies

Both dev container configurations run `bootstrap-devdeps.sh` after creation.
It creates the workspace `.venv`, installs pinned pip and `requirements-dev.txt`
with `requirements-build.txt` constraining isolated Python builds, and uses
Mise to install the locked Node.js LTS and pnpm versions. pnpm installs Biome
from the workspace lockfile. The bootstrap also sets up Playwright's headless
Chromium, its Linux libraries, and FFmpeg (`ffmpeg` and `ffprobe`). This needs
network access and sudo for system packages. It runs outside the image build,
so the reproducibility check does not include these workspace dependencies.

For an existing dev container, rerun the same setup from the repository root.
If the image predates the Mise integration, [install Mise](https://mise.jdx.dev/) first or rebuild the container:

```sh
bash .devcontainer/bootstrap-devdeps.sh
.venv/bin/python scripts/doctor.py
.venv/bin/python -I -B tests/browser.py --only stills,formats,pages
```

## Container build clients

The image copies only `docker`, the Docker Buildx plugin, and `buildctl` from
upstream images pinned by digest. It does not install or start Docker Engine,
`buildkitd`, or a container runtime, and it does not mount a host socket.

To run the reproducibility check from the devcontainer, connect Buildx to an
existing BuildKit service you trust (use TLS for a network endpoint):

```sh
docker buildx create --name repro --driver remote <buildkit-endpoint>
BUILDX_BUILDER=repro bash .devcontainer/check-reproducibility.sh
```

For direct BuildKit commands, set `BUILDKIT_HOST` to the service address and
supply its TLS options as needed. Without a daemon or remote builder, the
clients can report their versions but cannot build images.

### Optional local builder

For a local sanity check without a remote service, select **Papercraft (local
Docker builder)** when creating a Codespace (under **New with options**), or
open `.devcontainer/local-builder/devcontainer.json` as the dev container
configuration on a local Docker host. This opt-in configuration uses the same
Containerfile and adds the Docker-in-Docker Feature, which starts a local Docker
daemon. It requires the host to allow privileged dev containers and uses extra
disk space for images and build cache. A running unprivileged container cannot
enable this by installing packages.

From that container, first check that the daemon and builder are available:

```sh
docker info
docker buildx create --name papercraft-repro --driver docker-container
docker buildx inspect papercraft-repro --bootstrap
BUILDX_BUILDER=papercraft-repro bash .devcontainer/check-reproducibility.sh
```

Commit build-input changes before running the check: it builds from `HEAD`.
The Feature ID uses an exact version tag in `local-builder/devcontainer.json`,
and `local-builder/devcontainer-lock.json` pins its digest. The Feature requests
an explicit Docker Engine version, and its installation is not part of the image
digest comparison. The default configuration remains client-only.

## Disk diagnostics

In the default configuration, `postCreateCommand` prints a read-only disk
snapshot in the creation log before bootstrapping dependencies. In VS Code,
run **Codespaces: View Creation Log** and
search for `Dev container disk diagnostics`. To get a fresh snapshot, run
from the repository root:

```sh
bash .devcontainer/disk-diagnostics.sh
```

The report shows free space and inodes, backing mounts, large directories
visible to the container user, and Docker storage if accessible. If `df`
reports much more usage than `du` can see, some usage may be outside the
container's view (for example, host-managed image layers). The report does
not identify those files or delete anything.

For an optional privileged snapshot, review the script and run it from the
repository root:

```sh
sudo bash .devcontainer/disk-diagnostics-root.sh
```

This includes root-only directories and checks for deleted files that are
still held open, if `lsof` is installed. It runs only on demand, not during
container creation. Container root still cannot inspect host-only storage.
Review the output for sensitive paths before sharing it.
