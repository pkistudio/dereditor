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

test('requires confirmation and the committed version before retrying through Pages', () => {
  const workflow = fs.readFileSync(path.join(rootDir, '.github/workflows/release.yml'), 'utf8');
  assert.match(workflow, /^  workflow_dispatch:$/m);
  assert.doesNotMatch(workflow, /^  (push|pull_request|release|schedule):/m);
  assert.match(workflow, /github\.event\.repository\.default_branch/);
  assert.match(workflow, /"\$CONFIRMATION" != "RELEASE"/);
  assert.match(workflow, /prepare-release\.js resolve --latest "\$latest" --increment "\$INCREMENT"/);
  assert.match(workflow, /"\$version" != "\$current"/);
  assert.match(workflow, /needs: resolve/);
  assert.match(workflow, /uses: \.\/\.github\/workflows\/pages\.yml/);
  assert.match(workflow, /release_version: \$\{\{ needs\.resolve\.outputs\.version \}\}/);
  assert.doesNotMatch(workflow, /gh release create|git (tag|commit|push)|npm publish|secrets\./);
});

test('keeps release documentation and lock metadata at the package version', () => {
  const releaseScript = fs.readFileSync(path.join(rootDir, 'scripts/prepare-release.js'), 'utf8');
  const releaseProcess = fs.readFileSync(path.join(rootDir, 'docs/release-process.md'), 'utf8');
  const npmPublishing = fs.readFileSync(path.join(rootDir, 'docs/npm-publishing.md'), 'utf8');
  const developmentProcess = fs.readFileSync(path.join(rootDir, 'docs/development-process.md'), 'utf8');
  const githubPrerequisites = fs.readFileSync(path.join(rootDir, 'docs/github-prerequisites.md'), 'utf8');
  const apiSpecification = fs.readFileSync(path.join(rootDir, 'docs/api-specification.md'), 'utf8');
  const releaseProcessVersion = releaseProcess.match(/^Version: (\S+)[ \t]*$/m)[1];
  const npmPublishingVersion = npmPublishing.match(/^Version: (\S+)[ \t]*$/m)[1];
  const developmentProcessVersion = developmentProcess.match(/^Version: (\S+)[ \t]*$/m)[1];
  const githubPrerequisitesVersion = githubPrerequisites.match(/^Version: (\S+)[ \t]*$/m)[1];

  assert.equal(releaseProcessVersion, packageJson.version);
  assert.equal(npmPublishingVersion, packageJson.version);
  assert.equal(developmentProcessVersion, packageJson.version);
  assert.equal(githubPrerequisitesVersion, packageJson.version);
  assert.match(releaseScript, /docs\/github-prerequisites\.md/);
  assert.match(
    apiSpecification,
    new RegExp('The current value is `' + packageJson.version.replaceAll('.', '\\.') + '`\\.')
  );
  assert.equal(packageLock.version, packageJson.version);
  assert.equal(packageLock.packages[''].version, packageJson.version);
});

test('publishes the staged npm artifact only after verified delivery or confirmed recovery', () => {
  const workflow = fs.readFileSync(path.join(rootDir, '.github/workflows/npm-publish.yml'), 'utf8');
  const pages = fs.readFileSync(path.join(rootDir, '.github/workflows/pages.yml'), 'utf8');
  const [setup, publish] = workflow.split('\n  publish:\n');
  assert.ok(setup && publish);
  assert.match(setup, /^  push:\n    branches: \[main\]$/m);
  assert.match(setup, /^  pull_request:\n    branches: \[main\]$/m);
  assert.doesNotMatch(workflow, /^  (release|pull_request_target|workflow_run|schedule):/m);
  assert.match(setup, /uses: \.\/\.github\/workflows\/pages\.yml\n    with:\n      release_version: ''/);
  assert.match(setup, /cancel-in-progress: false/);
  assert.match(setup, /^  workflow_dispatch:$/m);
  const recovery = setup.split('\n  recover:\n')[1];
  assert.ok(recovery);
  assert.doesNotMatch(recovery, /: write|environment:/);
  assert.match(recovery, /"\$CONFIRMATION" != "NPM_RELEASE"/);
  assert.match(recovery, /"\$AUTHENTICATION" != "trusted"/);
  assert.match(recovery, /gh release view/);
  assert.match(recovery, /\.isDraft == false and \.isPrerelease == false/);
  assert.match(recovery, /ref: refs\/tags\/\$\{\{ steps\.release\.outputs\.version \}\}/);
  assert.match(recovery, /persist-credentials: false/);
  assert.match(recovery, /npm ci[\s\S]+npm test[\s\S]+npm run check/);
  assert.match(publish, /needs: \[delivery, recover\]/);
  assert.match(publish, /!cancelled\(\)/);
  assert.match(publish, /github\.repository == 'pkistudio\/dereditor'/);
  assert.match(publish, /github\.ref == 'refs\/heads\/main'/);
  assert.match(publish, /github\.event_name == 'push' && needs\.delivery\.result == 'success'/);
  assert.match(publish, /needs\.delivery\.outputs\.release-url != ''/);
  assert.match(publish, /needs\.delivery\.outputs\.commit == github\.sha/);
  assert.match(publish, /needs\.delivery\.outputs\.previous != needs\.delivery\.outputs\.version/);
  assert.match(publish, /github\.event_name == 'workflow_dispatch' && needs\.recover\.result == 'success'/);
  assert.match(publish, /inputs\.confirmation == 'NPM_RELEASE'/);
  assert.match(publish, /contents: read\n      id-token: write/);
  assert.match(publish, /environment:\n      name: npm/);
  assert.match(publish, /https:\/\/www\.npmjs\.com\/package\/@pkistudio\/dereditor/);
  assert.doesNotMatch(publish, /checkout|contents: write|run:|npm ci/);
  assert.doesNotMatch(workflow, /secrets\.|token-bootstrap|NPM_TOKEN|NODE_AUTH_TOKEN|npm publish|git (commit|tag|push)/);
  const stage = pages.match(/uses: pkistudio\/managedrules\/actions\/stage-pages@([a-f0-9]{40})$/m);
  assert.ok(stage && stage[1]);
  assert.ok(pages.includes('actions/stage-npm@' + stage[1] + '\n'));
  assert.ok(recovery.includes('actions/stage-npm@' + stage[1] + '\n'));
  assert.ok(publish.includes('actions/publish-npm@' + stage[1] + '\n'));
  for (const output of ['version', 'release-url', 'npm-id', 'integrity', 'commit']) {
    assert.ok(publish.includes('needs.delivery.outputs.' + output + ' || needs.recover.outputs.' + output));
  }
});

test('keeps npm publishing scoped to the pkistudio user package', () => {
  const workflow = fs.readFileSync(path.join(rootDir, '.github/workflows/npm-publish.yml'), 'utf8');
  const npmPublishing = fs.readFileSync(path.join(rootDir, 'docs/npm-publishing.md'), 'utf8');

  assert.equal(packageJson.name, '@pkistudio/dereditor');
  assert.match(workflow, /@pkistudio\/dereditor/);
  assert.match(npmPublishing, /npm user `pkistudio`/);
  assert.match(npmPublishing, /an npm organization is not required/);
  assert.match(npmPublishing, /Workflow filename \| `npm-publish\.yml`/);
  assert.match(npmPublishing, /Environment name \| `npm`/);
  assert.match(npmPublishing, /private repository/);
  assert.match(npmPublishing, /provenance is not generated/);
});
