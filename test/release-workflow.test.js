const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  INITIAL_VERSION,
  incrementVersion,
  parseVersion,
  resolveVersion
} = require('../scripts/prepare-release.js');

const rootDir = path.join(__dirname, '..');
const packageJson = require('../package.json');
const packageLock = require('../package-lock.json');

test('uses 0.1.0 for the first implicit release', () => {
  assert.equal(INITIAL_VERSION, '0.1.0');
  assert.equal(resolveVersion(), '0.1.0');
  assert.equal(resolveVersion({ increment: 'major' }), '0.1.0');
});

test('resolves an explicitly requested stable version', () => {
  assert.equal(resolveVersion({ latest: '0.1.0', requested: '1.2.3' }), '1.2.3');
  assert.throws(() => resolveVersion({ latest: '1.2.3', requested: '1.2.3' }), /must be newer/);
  assert.throws(() => resolveVersion({ latest: '1.2.3', requested: 'v1.2.4' }), /X\.Y\.Z/);
  assert.throws(() => parseVersion('1.2.3-beta.1'), /X\.Y\.Z/);
});

test('increments major, minor, and patch versions', () => {
  assert.equal(incrementVersion('1.2.3', 'patch'), '1.2.4');
  assert.equal(incrementVersion('1.2.3', 'minor'), '1.3.0');
  assert.equal(incrementVersion('1.2.3', 'major'), '2.0.0');
  assert.throws(() => incrementVersion('1.2.3', 'revision'), /major, minor, or patch/);
});

test('requires a manual workflow dispatch and explicit RELEASE confirmation', () => {
  const workflow = fs.readFileSync(path.join(rootDir, '.github/workflows/release.yml'), 'utf8');

  assert.match(workflow, /^  workflow_dispatch:$/m);
  assert.match(workflow, /CONFIRMATION.*\n[\s\S]*!= "RELEASE"/);
  assert.doesNotMatch(workflow, /^  (push|schedule):$/m);
  assert.match(workflow, /--title "\$RELEASE_VERSION"/);
  assert.match(workflow, /--notes ""/);
});

test('keeps release documentation and lock metadata at the package version', () => {
  const releaseProcess = fs.readFileSync(path.join(rootDir, 'docs/release-process.md'), 'utf8');
  const releaseProcessVersion = releaseProcess.match(/^Version: (\S+)[ \t]*$/m)[1];

  assert.equal(releaseProcessVersion, packageJson.version);
  assert.equal(packageLock.version, packageJson.version);
  assert.equal(packageLock.packages[''].version, packageJson.version);
});
