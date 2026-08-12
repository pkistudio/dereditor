'use strict';

const fs = require('node:fs');
const path = require('node:path');

const INITIAL_VERSION = '0.1.0';
const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const rootDir = path.join(__dirname, '..');

function parseVersion(value, label = 'version') {
  const normalized = String(value || '').trim();
  const match = normalized.match(SEMVER_PATTERN);
  if (!match) {
    throw new Error(`${label} must use the X.Y.Z format without a v prefix: ${normalized || '(empty)'}`);
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    value: normalized
  };
}

function compareVersions(left, right) {
  for (const key of ['major', 'minor', 'patch']) {
    if (left[key] !== right[key]) {
      return left[key] - right[key];
    }
  }
  return 0;
}

function incrementVersion(version, increment) {
  const parsed = parseVersion(version, 'latest release version');
  switch (increment) {
    case 'major':
      return `${parsed.major + 1}.0.0`;
    case 'minor':
      return `${parsed.major}.${parsed.minor + 1}.0`;
    case 'patch':
      return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
    default:
      throw new Error(`increment must be major, minor, or patch: ${increment}`);
  }
}

function resolveVersion({ latest = '', requested = '', increment = 'patch' } = {}) {
  const latestValue = String(latest || '').trim();
  const requestedValue = String(requested || '').trim();

  if (requestedValue) {
    const requestedVersion = parseVersion(requestedValue, 'requested version');
    if (latestValue) {
      const latestVersion = parseVersion(latestValue, 'latest release version');
      if (compareVersions(requestedVersion, latestVersion) <= 0) {
        throw new Error(`requested version ${requestedValue} must be newer than latest release ${latestValue}`);
      }
    }
    return requestedValue;
  }

  if (!latestValue) {
    return INITIAL_VERSION;
  }

  return incrementVersion(latestValue, increment);
}

function replaceExactlyOnce(relativePath, pattern, replacement) {
  const filePath = path.join(rootDir, relativePath);
  const source = fs.readFileSync(filePath, 'utf8');
  const matches = source.match(pattern);
  if (!matches || matches.length !== 1) {
    throw new Error(`expected one version marker in ${relativePath}, found ${matches ? matches.length : 0}`);
  }
  fs.writeFileSync(filePath, source.replace(pattern, replacement));
}

function applyVersion(version) {
  const normalized = parseVersion(version).value;
  const packagePath = path.join(rootDir, 'package.json');
  const lockPath = path.join(rootDir, 'package-lock.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  const packageLock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));

  packageJson.version = normalized;
  packageLock.version = normalized;
  packageLock.packages[''].version = normalized;
  fs.writeFileSync(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);
  fs.writeFileSync(lockPath, `${JSON.stringify(packageLock, null, 2)}\n`);

  replaceExactlyOnce('app/static/dereditor-core.js', /const VERSION = '[^']+';/g, `const VERSION = '${normalized}';`);
  replaceExactlyOnce('app/static/dereditor.js', /const APP_VERSION = '[^']+';/g, `const APP_VERSION = '${normalized}';`);
  replaceExactlyOnce('README.md', /^Current version: \S+$/gm, `Current version: ${normalized}`);

  for (const relativePath of [
    'docs/api-specification.md',
    'docs/development-process.md',
    'docs/feature-specification.md',
    'docs/github-prerequisites.md',
    'docs/npm-publishing.md',
    'docs/release-process.md',
    'manuals/dereditor-developer-guide.md',
    'manuals/dereditor-user-manual.md'
  ]) {
    replaceExactlyOnce(relativePath, /^Version: \S+[ \t]*$/gm, `Version: ${normalized}`);
  }

  replaceExactlyOnce(
    'docs/api-specification.md',
    /The current value is `\d+\.\d+\.\d+`\./g,
    `The current value is \`${normalized}\`.`
  );

  replaceExactlyOnce(
    'manuals/dereditor-developer-guide.md',
    /pkistudio-dereditor-\d+\.\d+\.\d+\.tgz/g,
    `pkistudio-dereditor-${normalized}.tgz`
  );
}

function readOption(args, option, fallback = '') {
  const index = args.indexOf(option);
  return index === -1 ? fallback : (args[index + 1] || '');
}

function main(args) {
  const command = args[0];
  if (command === 'resolve') {
    process.stdout.write(resolveVersion({
      latest: readOption(args, '--latest'),
      requested: readOption(args, '--version'),
      increment: readOption(args, '--increment', 'patch')
    }));
    return;
  }
  if (command === 'apply') {
    applyVersion(args[1]);
    return;
  }
  throw new Error('usage: prepare-release.js resolve [--latest X.Y.Z] [--version X.Y.Z] [--increment major|minor|patch] | apply X.Y.Z');
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = {
  INITIAL_VERSION,
  applyVersion,
  incrementVersion,
  parseVersion,
  resolveVersion
};
