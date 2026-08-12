const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const rootDir = path.join(__dirname, '..');
const packageJson = require('../package.json');

function read(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), 'utf8');
}

test('validates pull requests and the default branch in CI', () => {
  const workflow = read('.github/workflows/ci.yml');

  assert.match(workflow, /^  pull_request:$/m);
  assert.match(workflow, /^  push:$/m);
  assert.match(workflow, /^      - main$/m);
  assert.match(workflow, /run: npm ci/);
  assert.match(workflow, /run: npm test/);
  assert.match(workflow, /run: npm run check/);
  assert.match(workflow, /git diff --check/);
  assert.match(workflow, /git diff --exit-code/);
});

test('requires issue branches and unprompted draft pull request creation', () => {
  const guidelines = read('AGENTS.md');
  const process = read('docs/development-process.md');

  for (const source of [guidelines, process]) {
    assert.match(source, /GitHub Issue/);
    assert.match(source, /agent\/issue-<number>-/);
    assert.match(source, /Draft pull request/i);
    assert.match(source, /Closes #<number>/);
    assert.match(source, /without (?:an |a )?(?:additional|separate) approval prompt/i);
  }
});

test('releases only module-impacting changes after an explicit merge request', () => {
  const guidelines = read('AGENTS.md');
  const process = read('docs/development-process.md');
  const releaseProcess = read('docs/release-process.md');
  const npmPublishing = read('docs/npm-publishing.md');

  for (const source of [guidelines, process, releaseProcess, npmPublishing]) {
    assert.match(source, /(?:explicit[^\n]*merge|merge[^\n]*explicit)/i);
    assert.match(source, /without (?:an |a )?additional .*approval prompt/i);
    assert.match(source, /module-impacting/i);
    assert.match(source, /merge-only/i);
  }

  assert.match(process, /defaulting to `patch`/);
  assert.match(process, /releaseRequired` is `false`/);
  assert.match(process, /do not dispatch either release workflow/);
  assert.match(process, /confirmation `RELEASE`/);
  assert.match(process, /confirmation `NPM_RELEASE`/);
  assert.match(process, /Trusted Publishing/);
});

test('documents the GitHub settings required by the agent workflow', () => {
  const prerequisites = read('docs/github-prerequisites.md');

  assert.match(prerequisites, new RegExp(`^Version: ${packageJson.version.replaceAll('.', '\\.')}$`, 'm'));
  assert.match(prerequisites, /Actions: Read and write/);
  assert.match(prerequisites, /DEREDITOR_GH_TOKEN/);
  assert.match(prerequisites, /require the `Test` status check/);
  assert.match(prerequisites, /Required reviewers\*\*: none/);
  assert.match(prerequisites, /Workflow filename \| `npm-publish\.yml`/);
  assert.match(prerequisites, /Allowed action \| `npm publish`/);
});

test('requires public Pages deployment before a GitHub Release', () => {
  const guidelines = read('AGENTS.md');
  const process = read('docs/development-process.md');
  const releaseProcess = read('docs/release-process.md');
  const prerequisites = read('docs/github-prerequisites.md');

  for (const source of [guidelines, process, releaseProcess]) {
    assert.match(source, /github-pages/);
    assert.match(source, /exact .*commit/i);
  }

  assert.match(process, /https:\/\/pkistudio\.github\.io\/dereditor\//);
  assert.match(releaseProcess, /browser smoke test/i);
  assert.match(prerequisites, /Source\*\* to \*\*GitHub Actions/);
  assert.match(prerequisites, /allow only branch `main`/);
  assert.match(prerequisites, /Required reviewers\*\*: none/);
});
