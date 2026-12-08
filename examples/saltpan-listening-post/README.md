# Saltpan Listening Post

**Brief.** Build a silent, tabletop-scale pop-up diorama of a fictional listening station on a dry salt flat after sunrise. A broad analogue dish listens over copper survey huts, pale mineral crust and slate ridges. No hero, sky, water, horizon, stock art, or image generation. This is an original exercise of `skills/papercraft/SKILL.md`, not a variant of the countryside template.

## Paper spec

| Decision | Specification |
|---|---|
| Subject | A seven-unit teal dish is the first read. An S-shaped survey track leads from a foreground slate bank to the station and out through the flats. |
| Stock | Warm off-white (`#f4efe3`), printed ink over quiet natural tooth; rigid station stock and thin slate facets, both matte. |
| Palette | Salt `#d9cfb8`, crust `#eee2c7`, sand `#b99575`, dish `#386a6c`, basin teal `#255052`, faded teal `#7b9d8a`, copper `#a34f36`, signal amber `#e9ad55`, slate `#575971`, ink `#392c2e`, leak `#965b44`, warm key `#ffe1bc`. |
| Light | Warm key from upper camera-left at roughly 50° elevation, fill around 0.27 of key; warm copper contact and cast shadow. No gloss or colour fog. |
| Lens and format | 960×540 (16:9), 27° vertical lens, 49° down, shallow depth band on the dish mast and roof panels; larger slate cuts cross the lower corners. |
| Ground and layout | Continuous dry salt sheet with broken mineral scales and a curving survey track. Equipment yards and mixed slate/mineral clusters flank the track; the tilted dish stands left of centre above the maintenance hut. |
| Structures and prints | Slotted main dish and beacon; folded equipment huts and relay boxes; nested slate sails; facing mineral blades, salt fans, scrub, posts, cases and route flags. Teal dish panels carry cream ribbing and amber coupling plates; huts carry riveted insets, vents and amber panes. |
| Motion and life | Three cued waves from the fixed browser clock (near cuts, far cuts, station); seeded salt dust, dry drifting flakes and a few swallows. No free-running clock in capture mode. |
| QA | Prove the print in `?test`; capture flat, rising and settled at 60 ticks/s; replay in a separate browser and compare decoded RGB pixels. Inspect a key-only settled frame and report the look metrics separately from the exact-repeat gate. |

## Run locally

From the repository root, install the Python/browser dependencies used by `capture.py` and the locked JavaScript dependencies, or open the dev container and let it bootstrap them. This example loads three.js 0.187.0 from the workspace, not the template's CDN. Once dependencies are installed, the scene and replay do not need network access.

```bash
mise install --locked
mise exec -- pnpm install --frozen-lockfile --ignore-scripts
.venv/bin/python scripts/replay_saltpan.py
```

The replay runs the skill's `capture.py` twice in separate browser processes. Each run resets the harness and captures flat (0 s), rising (0.8 s), and settled (3 s) at 60 ticks/s and 960×540. Each phase must differ from the other phases, and each corresponding decoded RGB frame must match exactly. The script prints its output directory and writes captures, browser logs and a `replay.json` report. Use `--out /path/to/new-directory` to keep them at a known location. Exact agreement is checked within one browser/renderer environment, not promised across machines, browser releases, or GPU drivers.

To view the live fold-up, run `mise run serve:saltpan` and open <http://127.0.0.1:8000/>.
The task needs Mise and Python 3, installs the frozen pnpm dependencies, and serves only the scene and the JavaScript it imports. It does not need the Python dev packages. If the packages are already installed, run `python3 scripts/serve_saltpan.py --port 8001` directly to use a different port. In Codespaces, open the forwarded port and keep it private.

For the print and shadow review, use the same capture tool with the one-dish proof and the key-only view:

```bash
review=$(mktemp -d)
.venv/bin/python skills/papercraft/scripts/capture.py . 'material:time=2,60' \
  --page 'examples/saltpan-listening-post/index.html?test' --size 960x540 --out "$review"
.venv/bin/python skills/papercraft/scripts/capture.py . key \
  --page examples/saltpan-listening-post/index.html --size 960x540 --out "$review"
.venv/bin/python skills/papercraft/scripts/measure.py /path/to/replay/first/settled.png --profile storybook
```

The look metrics are diagnostic, separate from the replay pass/fail. At 960×540 the storybook metric resamples to 1600×900, so inspect the actual prints and contact shadows as well.

## Local review

The one-dish proof and key-only frame showed the cardstock edge, contact shading and sideways cast shadows. In the settled view, the harness counted 199 card meshes in frame. Adding mineral inclusions and denser clusters raised the storybook result from 17 to 19 of 20 gates; the remaining warning was open ground in the sharp band (`barePct` 60.2, gate ≤58). All three phases were distinct and repeated pixel-for-pixel in the local headless Chromium run.
