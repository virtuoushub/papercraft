import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

function run(workspace, task, ...args) {
  const result = spawnSync(process.env.npm_execpath || 'pnpm', ['run', task, ...args], {
    cwd: workspace,
    encoding: 'utf8',
    timeout: 20_000
  });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('the Biome check rejects formatting drift without rewriting it', (t) => {
  const workspace = mkdtempSync(join(tmpdir(), 'papercraft-format-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  for (const name of ['biome.json', 'package.json']) {
    copyFileSync(join(root, name), join(workspace, name));
  }
  symlinkSync(join(root, 'node_modules'), join(workspace, 'node_modules'), 'junction');

  const fixture = join(workspace, 'skills', 'papercraft', 'assets', 'lib', 'format-fixture.js');
  const original = 'export const sample={ paper:true };\n';
  const formatted = 'export const sample = { paper: true };\n';
  mkdirSync(dirname(fixture), { recursive: true });
  writeFileSync(fixture, original);

  // This fixture is lint-clean, so only the format check should reject it.
  const lint = run(workspace, 'lint:js');
  assert.equal(lint.status, 0, lint.output);
  const rejected = run(workspace, 'check:js');
  assert.equal(rejected.status, 1, rejected.output);
  assert.match(rejected.output, /Formatter would have printed/);
  assert.equal(readFileSync(fixture, 'utf8'), original, 'the check must not rewrite the fixture');

  const fix = run(workspace, 'format:js', '--write');
  assert.equal(fix.status, 0, fix.output);
  assert.equal(readFileSync(fixture, 'utf8'), formatted);
  const accepted = run(workspace, 'check:js');
  assert.equal(accepted.status, 0, accepted.output);
  assert.equal(readFileSync(fixture, 'utf8'), formatted);
});
