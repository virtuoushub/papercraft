# papercraft

An agent skill for building games, interactive scenes, web pages, animations and videos in one handcrafted
**pop-up papercraft style**, for any subject: printed cardstock pieces with thin cut edges that fold up on hinges from
a printed ground, soft layered shadows coloured by the world, a tilt-shift macro lens looking down into the world,
calm hinge motion and soft paper sounds.

It teaches the method and carries the hard-won numbers from a shipped three.js pop-up game: what makes a frame read as
a photographed paper model (matte paper, every print a small layered paper collage with contrasting accents, a thin
dark cut edge with a pale highlight on the lit side, soft shadows tinted by the world, a dense world of chunky pieces,
a tilt-shift macro lens), how to build any piece from a set of structure types you can extend (slotted crosses,
layered flats, folded boxes and prisms, domes, printed water, and built decks, bridges and stairs for anything walked
on), how paper moves, lives and sounds, how to build a character whose cards never cut into each other, and a
measure-and-critique loop.

Your prompt and your references decide the world: its palette, ground, buildings, creatures and weather. References
are one way to set the direction: a shot of a paper model can be the look target itself, while photos, sketches or a
moodboard give the theme and the designs, which the agent rebuilds in paper. It uses an image generator only when
you ask it to, and everything can be made in code. A gallery of five worlds from the source game, each with the
prompt that made it, shows the quality bar, and sixteen more frames (a reef, a station deck, a rainy city, an
interior, a page UI, a figure sheet, ...) show how far the style reaches; none of it is content to copy. The agent designs and writes its
own subject's pieces; the bundled code is plumbing (paper, cards, the layered print, hinges, light, lens, walking,
life) plus worked examples from one countryside world.

The same world renders in any frame: a 16:9 film, a 9:16 Reel, a square or 4:5 post, a 4K master, an ultrawide still
or a phone page. The lens keeps to the frame's short side, a vertical frame comes closer and keeps the subject clear
of the platform's captions, and prints and blur follow the resolution. `capture.py` renders stills and MP4 clips at
the standard sizes (`--size reel`, `square`, `4k`, ...).

## Install

```bash
npx skills add xikhar/papercraft
```

Or copy `skills/papercraft/` into your agent's skills folder. Works with any agent that supports
[Agent Skills](https://agentskills.io) (Claude Code, Codex, Cursor, Gemini CLI, OpenCode, ...). Then just ask for
something paper:

- "make our bakery landing page feel like a pop-up storybook"
- "a small three.js scene of a harbour town that folds up out of the ground"
- "a dome on Mars as a paper diorama, with a rover that pops up"
- "a 20-second paper diorama animation of a city waking up, rendered to mp4"
- "a night market on stilts over a lagoon, in the colours of the photos I attached"
- "a forest shrine from this moodboard; generate a few concept frames first and let me pick one"
- "an 8-second vertical Reel of a paper lighthouse town waking up at dawn"

## What is inside

```
skills/papercraft/
|-- SKILL.md                 the material model, direction from references, the paper spec, routing, workflow, checks
|-- references/              loaded on demand: gallery, structures (the structure types), look, palettes,
|                            mechanisms, motion, worlds, procedural art, formats (sizes, safe areas, export),
|                            image-gen (optional references), sound, paper UI, three.js, 2D web, engines, process
|-- assets/
|   |-- lib/                 the plumbing, import as is:
|   |                        paperkit-2d.js (paper sheets, cut outlines, ngon/roundedRect/cloud, outline validation,
|   |                        layered print, drawing-to-cut, 2D decks)
|   |                        paperkit-3d.js (paper material, cards with thickness, laminated imageCard cutouts,
|   |                        extrudedLayerStack reliefs, hinges, the cross family, fan pairs, box folds, prism folds
|   |                        on any plan, platforms, PCSS soft shadows, macro lens)
|   |                        paper-motion.js (latched paper spring, wind sway, fixed clock, walk field, glideSchedule,
|   |                        polarCameraPos, checkContinuity with cuts and loop seams)
|   |                        paper-sound.js (procedural paper foley, warm/crisp/soft presets, collector, WAV export)
|   |                        paper-music.js (procedural felt-piano, wooden-hall reverb, harp & bells, live + offline)
|   |                        paper-life.js (weather, flyers, smoke, bursts, cloud shadows, terrain-aware creatures)
|   |-- examples/            worked examples to read, not parts to assemble: countryside.js (one world's pieces and
|   |                        prints), built-ground.js (a bridge, stairs on stringers, a ramp, a masonry terrace, a
|   |                        cottage)
|   |-- templates/           popup-3d (three.js: a fixed harness; the hero is optional, and a film scripts its
|   |                        rises, camera, light over time and score) and popup-2d (Canvas 2D: a walking hero's world), each with
|   |                        an example scene to replace; popup-3d/structures.html: the hinged structure types in
|   |                        plain placeholders
|   |-- gallery/             five worlds from the source game (forest, desert, snow, spring, autumn): the quality
|   |                        bar, each paired with its prompt in references/gallery.md; gallery/range/: sixteen
|   |                        generated direction frames of other subjects and kinds of work in the same craft
|   `-- lights.json          light presets by light condition (key, fill, shadow colour, haze)
`-- scripts/                 capture.py (headless frames and colour-checked MP4s at any format size, timeline=,
                             time= stills of a film, --audio mix, --loop, --verify-frames, walks, build report),
                             extract_cutouts.py (chroma-key
                             cutout splitter and despill), measure.py (look metrics), ab_sheet.py, paper_textures.py
tests/                       node tests/unit.mjs (the kit's engine-free parts); python tests/cutouts.py (the
                             cutout splitter on drawn sheets with known answers); python tests/browser.py (the
                             templates in a real browser: page errors, look gates, hero clipping, video frames
                             and colour on both capture paths, a film's light, lamps and stills, audio levels;
                             about three minutes)
```

The templates are a fixed harness with a replaceable look: serve `skills/papercraft/assets/` over http
(`npx serve skills/papercraft/assets` or `python -m http.server -d skills/papercraft/assets 8000`) and open
`/templates/popup-3d/` or `/templates/popup-2d/` (`/templates/popup-3d/structures.html` shows the hinged structure
types). Both example scenes walk a hero with WASD / arrows (`?still` for the fixed overview); the 3D harness also
runs with no hero (a diorama, a film), the 2D one needs one. In your own project, copy `assets/lib/` and
the template's harness (`harness.js` for 3D, `harness-2d.js` for 2D), write your own `scene.js`, and point
`"papercraft/"` in the page's import map at the folder that holds `lib/`. Add `?size=1080x1920` (or `?aspect=9:16`) to
see another format. For review frames, `python skills/papercraft/scripts/capture.py <project folder> overview
"walk=x,z;x,z"` renders them headless (it needs Playwright with Chrome, and ffmpeg for video) and reports the build
time, the slowest prints, whether the hero's cards cut into each other and any page error; `--size reel
"clip:timeline=8,30" --audio` renders a vertical clip with its sound and encodes the MP4.

## Codespaces with a local Docker builder

[Create a Codespace with the local Docker builder](https://codespaces.new/virtuoushub/papercraft?ref=test%2Flocal-papercraft-smoke&devcontainer_path=.devcontainer%2Flocal-builder%2Fdevcontainer.json). The URL preselects the branch (`ref`) and dev container configuration (`devcontainer_path`); review the options before creating it. Change `ref` to use another branch that already contains the configuration on GitHub.

You can also open **Code → Codespaces → ⋯ → New with options** on GitHub and select **Papercraft (local Docker builder)**. Once it opens, run `docker info`, then follow the [local builder setup](.devcontainer/README.md#optional-local-builder) to run the reproducibility check. The default Codespace has Docker clients but no daemon. An existing `*.github.dev` Codespace URL opens that workspace; it doesn't change its configuration.

## Python scripts and tests

From the repository root, use a virtual environment. The pinned dependencies below were tested with Python 3.15, which is also the dev container's Python version. The [dev container bootstrap](.devcontainer/README.md#workspace-dev-dependencies) installs the Python and JavaScript dev dependencies and the browser and video tools automatically.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install pip==26.3
python -m pip install --build-constraint requirements-build.txt -r requirements-dev.txt
ruff check .
python -B -m unittest discover -s tests -p script_regressions.py
```

Installing `requirements-dev.txt` requires Git to fetch the pinned `skills-ref` source.
`requirements-build.txt` pins the isolated build backend and its dependencies for that source.

On Windows PowerShell, activate with `.\.venv\Scripts\Activate.ps1`. If you only need the image and measurement scripts, install `requirements.txt` instead. The browser templates themselves do not need these Python packages.

## Original local skill examples

[Saltpan Listening Post](examples/saltpan-listening-post/) is an original papercraft scene built from a written
brief, not the stock template scene. Run `mise run serve:saltpan` and open <http://127.0.0.1:8000/> to preview it.
Run `python scripts/replay_saltpan.py` after bootstrapping dev dependencies
to capture three fixed-clock phases twice and compare their decoded pixels. The example includes its paper spec
and manual review commands.

[The Marigold Lock](examples/kitchen-sink/) is the kitchen-sink example: cross a folding bridge with a paper puppet,
replay a scripted dusk film, or isolate the pierced waterwheel to inspect the stock. Its readme maps techniques to source
files and includes local preview, capture, and audio export commands. Run `python -I -B tests/browser.py --only kitchen-sink`
to check the fold replay and bridge crossing in Chromium.

## JavaScript formatting, lint, and tests

Install [Mise](https://mise.jdx.dev/) if it is not already available. `mise.toml` and `mise.lock` pin
Node.js LTS and pnpm. From the repository root:

```bash
mise install --locked
mise exec -- pnpm install --frozen-lockfile --ignore-scripts
mise exec -- pnpm run check:js
mise exec -- pnpm run test:js
```

[Biome](https://biomejs.dev/installation/quick-start/) checks lint and formatting in
`skills/papercraft/assets/**/*.js` and the Saltpan example's JavaScript. Use
`mise exec -- pnpm run format:js --write` to format the JavaScript or `mise exec -- pnpm run lint:js --write`
to apply safe lint fixes separately. The bundled browser templates do not need pnpm or Biome at runtime.

With both sets of dev dependencies installed, `python scripts/validate.py` runs the
[Agent Skills reference validator](https://agentskills.io/specification#validation), Ruff across the repository's
Python files, and Biome lint and formatting for the configured JavaScript. See the
[local quality-check SOP](docs/local-quality-checks.md) for the commands and failure workflow.

## Local setup doctor

After activating the Python virtual environment, run `python scripts/doctor.py`. It checks the Python dev
packages, Mise-managed Node.js and pnpm, Biome, headless Chromium with WebGL 2, and the FFmpeg tools. It
reports free workspace space, suggests fixes, and exits nonzero if a check fails. It does not install anything
or run the full test suite.

## Local browser smoke test

With the virtual environment active, use an installed Chrome or download Playwright's headless Chromium:

```bash
python -m playwright install chromium --only-shell
```

If Chromium reports missing shared libraries on Linux, install its system dependencies with
`python -m playwright install-deps chromium` (requires package-manager privileges). The 3D pages also need
access to `cdn.jsdelivr.net` to load three.js.

Run the still-only smoke test and keep the frames for review:

```bash
out=$(mktemp -d)
python -I -B tests/browser.py --only stills,formats,pages --keep "$out"
printf 'Captures: %s\n' "$out"
```

This exercises 3D day, dusk and night captures with look and hero-clipping checks, a 1080×1920 Reel still,
the structure sampler and the 2D template. It needs neither `ffmpeg` nor `ffprobe`. For the full browser
suite (including video, film and audio), put both tools on `PATH` and run `python -I -B tests/browser.py`.
Browser binaries and FFmpeg are not installed by pip.

## License

MIT
