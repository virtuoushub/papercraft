"""Validate the Papercraft skill, lint its scripts, and check JavaScript formatting."""

import subprocess
import sys
from pathlib import Path


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    skill = Path("skills/papercraft")
    python_setup = "Activate your virtual environment and run `python -m pip install -r requirements-dev.txt`."
    js_setup = "Install Mise (https://mise.jdx.dev/), then run `mise install --locked` from the repository root."
    commands = (
        (["skills-ref", "validate", str(skill)], python_setup),
        (["ruff", "check", str(skill / "scripts")], python_setup),
        (["mise", "exec", "--locked", "--", "pnpm", "run", "check:js"], js_setup),
    )
    failed = False
    for command, setup in commands:
        try:
            result = subprocess.run(command, cwd=root, check=False)
        except FileNotFoundError:
            print(f"{command[0]} not found on PATH. {setup}", file=sys.stderr)
            failed = True
        else:
            if result.returncode != 0:
                failed = True
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
