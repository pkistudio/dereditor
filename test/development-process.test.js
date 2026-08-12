const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const rootDir = path.join(__dirname, '..');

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

test('treats an explicit merge request as the full versioned release authorization', () => {
  const guidelines = read('AGENTS.md');
  const process = read('docs/development-process.md');
  const releaseProcess = read('docs/release-process.md');
  const npmPublishing = read('docs/npm-publishing.md');

  for (const source of [guidelines, process, releaseProcess, npmPublishing]) {
    assert.match(source, /(?:explicit[^\n]*merge|merge[^\n]*explicit)/i);
    assert.match(source, /without (?:an |a )?additional .*approval prompt/i);
  }

  assert.match(process, /defaulting to `patch`/);
  assert.match(process, /confirmation `RELEASE`/);
  assert.match(process, /confirmation `NPM_RELEASE`/);
  assert.match(process, /Trusted Publishing/);
});
