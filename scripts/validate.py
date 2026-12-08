"""Validate the Papercraft skill, lint repository Python, and check JavaScript."""

import shutil
import subprocess
import sys
import sysconfig
from pathlib import Path


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    skill = Path("skills/papercraft")
    python_setup = "Install this Python environment's dev dependencies as described in README.md (Python scripts and tests)."
    js_setup = "Install Mise (https://mise.jdx.dev/), then run `mise install --locked` from the repository root."
    scripts = sysconfig.get_path("scripts")

    def python_tool(name: str) -> str:
        return shutil.which(name, path=scripts) or name

    commands = (
        ([python_tool("skills-ref"), "validate", str(skill)], python_setup),
        ([python_tool("ruff"), "check", "."], python_setup),
        (["mise", "exec", "--locked", "--", "pnpm", "run", "check:js"], js_setup),
    )
    failed = False
    for command, setup in commands:
        try:
            result = subprocess.run(command, cwd=root, check=False)
        except FileNotFoundError:
            print(f"{Path(command[0]).name} not found. {setup}", file=sys.stderr)
            failed = True
        else:
            if result.returncode != 0:
                failed = True
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
