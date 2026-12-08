"""Check the local Papercraft development tools without installing anything."""

import json
import shutil
import subprocess
import sys
import tomllib
from importlib import metadata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def command(*args: str) -> str:
    result = subprocess.run(args, cwd=ROOT, capture_output=True, text=True, errors="replace", timeout=15, check=False)
    if result.returncode:
        output = (result.stderr.strip() or result.stdout.strip()).splitlines()
        raise RuntimeError(output[0] if output else f"exited with status {result.returncode}")
    return result.stdout.strip()


def python_tools() -> str:
    if sys.prefix == sys.base_prefix:
        raise RuntimeError("not running inside a Python virtual environment")
    packages = ("numpy", "pillow", "playwright", "ruff", "skills-ref")
    return ", ".join(f"{name} {metadata.version(name)}" for name in packages)


def pinned_version(tool: str, version: str) -> str:
    # `mise which` checks the installed tool without auto-installing it.
    executable = command("mise", "which", tool)
    actual = command(executable, "--version")
    if actual.removeprefix("v") != version:
        raise RuntimeError(f"expected {version}, got {actual}")
    return actual


def biome_version(expected: str) -> str:
    actual = command("mise", "exec", "--locked", "--", "pnpm", "exec", "biome", "--version")
    if actual.split()[-1:] != [expected]:
        raise RuntimeError(f"expected Biome {expected}, got {actual}")
    return actual


def browser_check() -> str:
    from playwright.sync_api import Error, sync_playwright

    try:
        with sync_playwright() as playwright:
            try:
                browser = playwright.chromium.launch(channel="chrome", timeout=10_000)
            except Error:
                browser = playwright.chromium.launch(timeout=10_000)
            try:
                if not browser.new_page().evaluate('() => !!document.createElement("canvas").getContext("webgl2")'):
                    raise RuntimeError("headless Chromium launched, but WebGL 2 is unavailable")
                return f"Chromium {browser.version}; WebGL 2 available"
            finally:
                browser.close()
    except Error as exc:
        raise RuntimeError(str(exc)) from exc


def main() -> int:
    failures = 0

    def check(label, probe, hint):
        nonlocal failures
        try:
            result = probe()
        except (OSError, RuntimeError, ImportError, subprocess.SubprocessError) as exc:
            failures += 1
            detail = str(exc).strip().partition("\n")[0] or type(exc).__name__
            print(f"FAIL {label}: {detail[:240]}\n     {hint}")
            return False
        print(f"OK   {label}: {result}")
        return True

    print(f"Papercraft doctor (Python {sys.version.split()[0]})")
    check("Python dev packages", python_tools, "Activate .venv and run `python -m pip install -r requirements-dev.txt`.")
    if check("Mise", lambda: command("mise", "--version"), "Install Mise from https://mise.jdx.dev/."):
        with (ROOT / "mise.toml").open("rb") as file:
            versions = tomllib.load(file)["tools"]
        ready = [
            check(tool, lambda tool=tool: pinned_version(tool, versions[tool]), "Run `mise install --locked`.")
            for tool in ("node", "pnpm")
        ]
        if all(ready):
            expected = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["devDependencies"]["@biomejs/biome"]
            check("Biome", lambda: biome_version(expected), "Run `mise exec -- pnpm install --frozen-lockfile --ignore-scripts`.")
    check("Browser", browser_check, "Install headless Chromium with `python -m playwright install chromium --only-shell` and its system libraries.")
    for tool in ("ffmpeg", "ffprobe"):
        check(tool, lambda tool=tool: command(tool, "-version").splitlines()[0], "Install FFmpeg with both CLI tools on PATH.")
    print(f"INFO Workspace free space: {shutil.disk_usage(ROOT).free / 1024**3:.1f} GiB")
    print(f"{failures} check(s) failed." if failures else "All local checks passed.")
    return int(failures > 0)


if __name__ == "__main__":
    sys.exit(main())
