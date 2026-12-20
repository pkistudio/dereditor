const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const rootDir = path.join(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), 'utf8');
}

test('stages the checked site and delegates publication to one pinned workflow', () => {
  const workflow = read('.github/workflows/pages.yml');
  const [build, publish] = workflow.split('\n  publish:\n');
  assert.ok(build && publish, 'The build and publish jobs must be separate');
  assert.doesNotMatch(build, /^  (push|pull_request):/m);
  assert.match(build, /value: \$\{\{ jobs\.publish\.outputs\.release-url \}\}/);
  assert.match(build, /npm-id: \$\{\{ steps\.npm\.outputs\.artifact-id \}\}/);
  assert.match(build, /integrity: \$\{\{ steps\.npm\.outputs\.integrity \}\}/);
  assert.match(build, /commit: \$\{\{ steps\.npm\.outputs\.commit \}\}/);
  assert.match(build, /if: github\.event_name == 'push' \|\| github\.event_name == 'pull_request'/);
  assert.match(build, /^  workflow_dispatch:$/m);
  assert.match(build, /^  workflow_call:$/m);
  assert.match(build, /github\.event\.repository\.default_branch/);
  assert.match(build, /contents: read/);
  assert.doesNotMatch(build, /: write/);
  assert.match(build, /fetch-depth: 0/);
  assert.match(build, /persist-credentials: false/);
  assert.match(build, /github\.event\.before \|\| github\.event\.pull_request\.base\.sha/);
  const stage = build.match(/uses: pkistudio\/managedrules\/actions\/stage-pages@([a-f0-9]{40})$/m);
  assert.ok(stage && stage[1]);
  assert.ok(build.includes('site: app/static\n'));
  for (const command of [
    'node scripts/prepare-release.js apply "$version"', 'npm ci', 'npm test', 'npm run check',
    'git diff --check', 'git diff --exit-code'
  ]) {
    assert.ok(build.slice(0, build.indexOf(stage[0])).includes(command), command);
  }
  assert.match(publish, /needs: build/);
  assert.match(publish, /contents: write/);
  assert.match(publish, /pages: write/);
  assert.match(publish, /id-token: write/);
  assert.ok(publish.includes('uses: pkistudio/managedrules/.github/workflows/pages-release.yml@' + stage[1] + '\n'));
  assert.match(publish, /product: DerEditor$/m);
  assert.match(publish, /tag-prefix: ''$/m);
  assert.match(publish, /standalone: false/);
  assert.match(publish, /version: \$\{\{ needs\.build\.outputs\.version \}\}/);
  assert.match(publish, /previous-version: \$\{\{ needs\.build\.outputs\.previous \}\}/);
  assert.match(publish, /requested-version: \$\{\{ inputs\.release_version \|\| '' \}\}/);
  assert.match(publish, /index-sha256: \$\{\{ needs\.build\.outputs\.sha \}\}/);
  assert.match(publish, /artifact-id: \$\{\{ needs\.build\.outputs\.id \}\}/);
  assert.doesNotMatch(workflow, /gh release create|git (tag|push)|npm publish|secrets\.|pull_request_target/);
});
