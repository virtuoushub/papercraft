"""Validate the Papercraft skill and lint its Python scripts."""

import subprocess
import sys
from pathlib import Path


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    skill = Path("skills/papercraft")
    commands = (
        ["skills-ref", "validate", str(skill)],
        ["ruff", "check", str(skill / "scripts")],
    )
    failed = False
    for command in commands:
        try:
            result = subprocess.run(command, cwd=root, check=False)
        except FileNotFoundError:
            print(
                f"{command[0]} not found on PATH. Activate your virtual environment "
                "and run `python -m pip install -r requirements-dev.txt` from the repository root.",
                file=sys.stderr,
            )
            failed = True
        else:
            if result.returncode != 0:
                failed = True
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
