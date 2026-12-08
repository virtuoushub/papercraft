"""Capture the Saltpan Listening Post twice and compare decoded RGB pixels."""

import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CAPTURE = ROOT / "skills/papercraft/scripts/capture.py"
PAGE = "examples/saltpan-listening-post/index.html"
SIZE = (960, 540)
FPS = 60
SHOTS = {"flat": 0, "rising": 0.8, "settled": 3}


def capture(out: Path) -> None:
    out.mkdir()
    cmd = [sys.executable, "-I", "-B", str(CAPTURE), str(ROOT)]
    cmd.extend(f"{name}:time={time},{FPS}" for name, time in SHOTS.items())
    cmd.extend(["--page", PAGE, "--size", f"{SIZE[0]}x{SIZE[1]}", "--out", str(out)])
    with (out / "capture.log").open("w", encoding="utf-8") as log:
        subprocess.run(cmd, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, check=True, timeout=180)


def read_pixels(path: Path) -> bytes:
    with Image.open(path) as image:
        if image.size != SIZE:
            raise ValueError(f"{path.name}: expected {SIZE}, got {image.size}")
        return image.convert("RGB").tobytes()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, help="new output directory (defaults to a temporary directory)")
    args = parser.parse_args()
    if args.out is None:
        out = Path(tempfile.mkdtemp(prefix="papercraft-saltpan-"))
    else:
        out = args.out.resolve()
        out.mkdir(parents=True)
    print(f"Captures: {out}", flush=True)
    first, second = out / "first", out / "second"
    try:
        capture(first)
        capture(second)
        report = {}
        for name, time in SHOTS.items():
            a = read_pixels(first / f"{name}.png")
            b = read_pixels(second / f"{name}.png")
            report[name] = {"seconds": time, "sha256_rgb": hashlib.sha256(a).hexdigest(), "identical": a == b}
        distinct = len({shot["sha256_rgb"] for shot in report.values()}) == len(SHOTS)
        (out / "replay.json").write_text(json.dumps({"size": SIZE, "fps": FPS, "distinct_phases": distinct, "shots": report}, indent=2) + "\n", encoding="utf-8")
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        print(f"Saltpan capture failed: {exc}. Check the capture logs under {out}.", file=sys.stderr)
        return 1
    for name, shot in report.items():
        print(f"{name}: {'identical' if shot['identical'] else 'DIFFERS'}  {shot['sha256_rgb']}")
    if not distinct:
        print("At least two phases have the same pixels; the choreography did not change the frame.", file=sys.stderr)
    return int(not distinct or not all(shot["identical"] for shot in report.values()))


if __name__ == "__main__":
    sys.exit(main())
