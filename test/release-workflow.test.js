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
  assert.match(workflow, /Require pre-merged version metadata/);
  assert.match(workflow, /git config user\.name "github-actions\[bot\]"/);
  assert.match(workflow, /git config user\.email "41898282\+github-actions\[bot\]@users\.noreply\.github\.com"/);
  assert.ok(workflow.indexOf('git config user.name') < workflow.indexOf('git tag --annotate'));
  assert.doesNotMatch(workflow, /git commit|HEAD:\$DEFAULT_BRANCH/);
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

test('publishes npm packages only through a separately confirmed manual workflow', () => {
  const workflow = fs.readFileSync(path.join(rootDir, '.github/workflows/npm-publish.yml'), 'utf8');

  assert.match(workflow, /^  workflow_dispatch:$/m);
  assert.match(workflow, /CONFIRMATION.*\n[\s\S]*!= "NPM_RELEASE"/);
  assert.doesNotMatch(workflow, /^  (push|release|schedule):$/m);
  assert.match(workflow, /name: npm\n/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /id-token: write/);
  assert.match(workflow, /node-version: 24/);
  assert.match(workflow, /npm@11\.19\.0/);
  assert.match(workflow, /gh release view/);
  assert.match(workflow, /ref: \$\{\{ steps\.version\.outputs\.publish_version \}\}/);
  assert.match(workflow, /npm publish --access public/);
  assert.doesNotMatch(workflow, /npm publish[^\n]*--provenance/);
  assert.doesNotMatch(workflow, /prepare-release\.js apply|git (?:commit|tag|push)/);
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
