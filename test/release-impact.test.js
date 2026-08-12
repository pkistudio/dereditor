const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const {
  classifyPaths,
  isModuleImpactingPath,
  normalizePath
} = require('../scripts/release-impact.js');

test('normalizes changed paths before classification', () => {
  assert.equal(normalizePath('./app\\static\\dereditor.js'), 'app/static/dereditor.js');
});

test('requires a release for runtime and public package contract changes', () => {
  for (const relativePath of [
    'app/server.js',
    'app/static/dereditor-core.js',
    'package.json',
    'package-lock.json',
    'pkistudio.ico',
    'LICENSE',
    '.npmignore'
  ]) {
    assert.equal(isModuleImpactingPath(relativePath), true, relativePath);
  }
});

test('keeps documentation, tests, CI, process, and tooling changes merge-only', () => {
  const paths = [
    'AGENTS.md',
    'README.md',
    '.github/workflows/ci.yml',
    'docs/github-prerequisites.md',
    'manuals/dereditor-user-manual.md',
    'journals/2026-08-12.md',
    'scripts/prepare-release.js',
    'test/release-impact.test.js'
  ];
  const result = classifyPaths(paths);

  assert.equal(result.releaseRequired, false);
  assert.deepEqual(result.modulePaths, []);
  assert.deepEqual(result.mergeOnlyPaths, [...paths].sort());
});

test('reports mixed pull requests as release-required', () => {
  const result = classifyPaths([
    'docs/feature-specification.md',
    'app/static/dereditor.js'
  ]);

  assert.equal(result.releaseRequired, true);
  assert.deepEqual(result.modulePaths, ['app/static/dereditor.js']);
  assert.deepEqual(result.mergeOnlyPaths, ['docs/feature-specification.md']);
});

test('defaults an unrecognized path to release-required', () => {
  assert.equal(isModuleImpactingPath('new-runtime-entry.js'), true);
});

test('accepts newline-delimited paths from standard input', () => {
  const scriptPath = path.join(__dirname, '..', 'scripts', 'release-impact.js');
  const result = spawnSync(process.execPath, [scriptPath], {
    encoding: 'utf8',
    input: 'docs/release-process.md\n.github/workflows/release.yml\n'
  });

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    releaseRequired: false,
    modulePaths: [],
    mergeOnlyPaths: ['.github/workflows/release.yml', 'docs/release-process.md']
  });
});
