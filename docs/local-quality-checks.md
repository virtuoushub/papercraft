# Local quality checks

Run these from the repository root after the [dev container bootstrap](../.devcontainer/README.md#workspace-dev-dependencies), or after installing the equivalent Python and locked JavaScript dependencies locally.

## 1. Run the validation gate

```bash
.venv/bin/python scripts/validate.py
```

The gate runs the Agent Skills validator, Ruff over all repository Python files, and Biome lint and formatting over the JavaScript configured in `biome.json`. It runs the remaining checks even if one fails and exits nonzero if any fail. It does not rewrite source files. On Windows, use `.venv\Scripts\python.exe` in place of `.venv/bin/python`.

To isolate lint failures:

```bash
.venv/bin/ruff check .
mise exec --locked -- pnpm run lint:js
```

Use `.venv/bin/ruff check . --fix` or `mise exec --locked -- pnpm run lint:js --write` for safe auto-fixes. To format the configured JavaScript, run `mise exec --locked -- pnpm run format:js --write` separately. Review the resulting diff; do not mix broad formatting with a behavioral fix unless it is needed.

## 2. Reproduce behavioral failures before fixing them

Write a focused regression and run it against the old behavior. Fix the failure, rerun the focused test, and then run the suite that covers the affected code. For a subprocess, use `check=True` if the next step requires successful output. Use `check=False` when the caller deliberately checks the return code, including tests where failure is the expected result.

```bash
.venv/bin/python -B -m unittest discover -s tests -p script_regressions.py
mise exec --locked -- pnpm run test:js
```

Run the relevant end-to-end checks as well. For the cutout and browser video paths:

```bash
.venv/bin/python -I -B tests/cutouts.py
.venv/bin/python -I -B tests/browser.py --only video
```

Browser and media checks need headless Chromium and, where applicable, FFmpeg. They are not part of the static validation gate. Before wrapping up, rerun the gate, run `git diff --check`, and report any checks you could not run.
