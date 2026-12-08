# The Marigold Lock

A kitchen-sink example of the [papercraft skill](../../skills/papercraft/SKILL.md). Where [Saltpan](../saltpan-listening-post/) is a silent, fixed-view diorama, this example uses one canal world as a walking scene, a short film, and an isolated stock test. The scene, prints, figure, score, and field-guide illustration are original and procedural. There are no external art assets or CDN requests.

## Preview

From the repository root, after installing dependencies (`mise install --locked` and `mise exec -- pnpm install --frozen-lockfile --ignore-scripts`), start a local server:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

- [Walk](http://127.0.0.1:8000/examples/kitchen-sink/): use **WASD or arrow keys** to take Lise across the lock. Toggle **Dusk** or fold the **Lock flag** independently. **Replay** resets the scene. The **Field guide** is a keyboard-accessible SVG/CSS paper overlay.
- [Film](http://127.0.0.1:8000/examples/kitchen-sink/?film): an eight-second dolly from the opening folds to the wheel at dusk. No walking hero. The score is mixed on export, not autoplayed in the preview.
- [Stock test](http://127.0.0.1:8000/examples/kitchen-sink/?test): just the wheel and its bearing on the printed page. Check the apertures, lit cut edges, matte fibre and contact shadows here before looking at the full scene.

## Paper spec

| Decision | Specification |
|---|---|
| Brief and subject | A small autumn canal lock, from pale afternoon light to dusk. A 6.8-unit pierced marigold wheel in front of the lockhouse is the first read; the straight deck linking the curving towpath is the second. No sky, horizon, table, gloss, or reference art. |
| Stock and colour | Quiet cream stock `#f4e9ce`; page `#cccac7`; paving `#e0cdb4`; canal `#547c89`; ripple `#a8c7bd`; berry `#963e59`; plum `#583651`; marigold `#e2ad50`; reed `#788452`; ink `#332b43`; slate-lilac shadow `#656286`; clay `#b57c68`. |
| Light and lens | Day key `#fff0dc`, camera-left at roughly 45° up; cool fill at 0.8:3, coloured leakage and contact shade. At dusk the key lowers and the warm window panes and one practical light come up. 29° vertical lens and 49° down in the wide walk view; foreground bank cards cross the bottom edge. |
| Ground and layout | One printed plane past all edges; the canal bends through it and the cobbled towpath climbs toward the cottages. Mixed groups of reeds, flowers, shingle, baskets, bollards and shrubs fill both banks without obstructing the crossing. The 3.62 × 9.75 deck rises 0.48 units over the sheet. |
| Build | Single facing cards, slotted crosses, four-card layered banks, a gabled box fold with a nested chimney, tapered prisms, an extruded marigold seal, open pier supports and perforated deck rails. The keeper has 15 cardstock cuts with profiles and separated swing lanes. |
| Motion and life | The three fold waves cue at 0.26, 0.63 and 1.03 s; each wave staggers across 0.42 s. The rotor turns at 0.36 rad/s after reveal. Four seeded life systems: chimney curls, drifting leaves, swallows and low motes. The film dollies from 45 to 35 units and blends dusk in from 3.7 to 7.2 s. |
| Sound and format | Sparse paper flap synthesis and path/deck footfalls; exported felt-piano score with paper peaks 18 dB below the music. Review landscape at 960×540, portrait at 540×960, and export at 24 fps, 8 s. |
| QA | Compare flat, rising, settled, key-only and stock frames. Walk onto the deck then off it, verify the rail and water blockers, inspect the wheel inside the portrait safe area, and verify video frames/audio on export. |

## Where to look

| Technique | Example code |
|---|---|
| Layered print, paired lip/shadow, glows, seeded variants, and die-cut openings | [`art.js`](art.js): `board`, `dressing`, `wheelPaint`, `wheelHoles` |
| Region printing and shared collision; open, level parallel-fold deck | [`scene.js`](scene.js): `printGround`, `platform`, `H.walk.add`, `.block`, `.wall` |
| Hinged supports, nested pieces and thin cardstock relief | [`scene.js`](scene.js): `waterwheel`, lockhouse ridge, rail panels and toll plaque |
| Multi-card character with distance-driven gait and surface-specific steps | [`keeper.js`](keeper.js): `makeKeeper`; [`scene.js`](scene.js): `H.setHero` |
| Deterministic reveal, replay and paper life | [`scene.js`](scene.js): fold waves, `createLife`, `H.onRestart`, `H.onStep` |
| Scripted camera, focus, graded light and export score | [`scene.js`](scene.js): film branch (`glideSchedule`, `checkContinuity`, `H.mixMood`, `renderScoreOffline`) |
| Paper controls and SVG field guide | [`index.html`](index.html), [`paper.css`](paper.css) |

This is a 3D example with an SVG/CSS overlay, not a replacement for the skill's [2D Canvas template](../../skills/papercraft/assets/templates/popup-2d/) or its [structure sampler](../../skills/papercraft/assets/templates/popup-3d/structures.html).

## Capture and verify

With the repository's Python/browser dev dependencies installed, run from the root:

```bash
out=$(mktemp -d)
page=examples/kitchen-sink/index.html
cap=skills/papercraft/scripts/capture.py

.venv/bin/python "$cap" . 'flat:time=0,60' 'rising:time=0.85,60' 'settled:time=3,60' key \
  'deck:walk=1,0' 'across:walk=1,0;1,-8' --page "$page" --size 960x540 --out "$out"
.venv/bin/python "$cap" . 'stock:time=2.2,60' --page "$page?test" --size 960x540 --out "$out"
.venv/bin/python "$cap" . 'approach:time=2,60' 'dusk:time=7.8,60' \
  --page "$page?film" --size 540x960 --safe all --out "$out"
.venv/bin/python "$cap" . 'marigold:timeline=8,24' --page "$page?film" \
  --size 960x540 --audio --verify-frames 4 --out "$out"
```

The six checks in `.venv/bin/python -I -B tests/browser.py --only kitchen-sink` include identical decoded pixels after restart, distinct fold phases, a clip-free keeper, the bridge crossing, and successful stock and portrait film captures. The local 320×180 export also produced 192 video frames, mixed AAC audio, and four verification frames. Start at that small size if rendering with software WebGL.

### Chromium `GPU stall due to ReadPixels`

This is a **performance warning**, not a scene failure. Chromium's ANGLE/OpenGL backend had to wait for pending WebGL drawing before it could read the pixels back. In the local headless run, the reported renderer was SwiftShader (software); an initial warning occurred on page load and an additional one during screenshots. No scene code calls WebGL `readPixels`. Screenshots/compositing or copying the canvas into WebCodecs frames can trigger the readback internally. The still/replay checks and MP4 export passed with the warning present.

Leave the warning visible unless you're only tidying logs. If capture is too slow, review at a smaller size with `--ss 1`, use the WebCodecs path where supported rather than forcing `--png-frames`, or use a browser with a working hardware-backed WebGL renderer. Investigate separately if accompanied by lost contexts, blank frames, or a failed capture.
