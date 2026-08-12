const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const rootDir = path.join(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), 'utf8');
}

test('deploys only the static application from the default branch', () => {
  const workflow = read('.github/workflows/pages.yml');

  assert.match(workflow, /^  push:$/m);
  assert.match(workflow, /^      - main$/m);
  assert.match(workflow, /^  workflow_dispatch:$/m);
  assert.match(workflow, /github\.event\.repository\.default_branch/);
  assert.match(workflow, /uses: actions\/configure-pages@v5/);
  assert.match(workflow, /uses: actions\/upload-pages-artifact@v4/);
  assert.match(workflow, /path: app\/static/);
  assert.doesNotMatch(workflow, /path: ['"]?\.(?:\/)?['"]?\s*$/m);
});

test('validates the application before deploying it', () => {
  const workflow = read('.github/workflows/pages.yml');
  const uploadIndex = workflow.indexOf('uses: actions/upload-pages-artifact@v4');

  assert.notEqual(uploadIndex, -1);
  for (const command of ['run: npm ci', 'run: npm test', 'run: npm run check', 'git diff --check']) {
    const commandIndex = workflow.indexOf(command);
    assert.notEqual(commandIndex, -1, command);
    assert.ok(commandIndex < uploadIndex, command);
  }
});

test('deploys through the protected Pages environment and verifies every file', () => {
  const workflow = read('.github/workflows/pages.yml');

  assert.match(workflow, /^  contents: read$/m);
  assert.match(workflow, /^  pages: write$/m);
  assert.match(workflow, /^  id-token: write$/m);
  assert.match(workflow, /needs: build/);
  assert.match(workflow, /name: github-pages/);
  assert.match(workflow, /steps\.deployment\.outputs\.page_url/);
  assert.match(workflow, /uses: actions\/deploy-pages@v4/);
  assert.match(workflow, /find app\/static -type f/);
  assert.match(workflow, /cmp --silent/);
});

test('blocks a release until the exact commit has a successful Pages deployment', () => {
  const workflow = read('.github/workflows/release.yml');

  assert.match(workflow, /^  deployments: read$/m);
  assert.match(workflow, /Require successful GitHub Pages deployment/);
  assert.match(workflow, /release_sha="\$\(git rev-parse HEAD\)"/);
  assert.match(workflow, /deployments\?sha=\$release_sha&environment=github-pages/);
  assert.match(workflow, /deployment_state.*\n[\s\S]*= "success"/);
  assert.match(workflow, /does not have a successful github-pages deployment/);
});
