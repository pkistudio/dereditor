'use strict';

const fs = require('node:fs');

const MODULE_EXACT_PATHS = new Set([
  '.npmignore',
  'LICENSE',
  'package-lock.json',
  'package.json',
  'pkistudio.ico'
]);
const MERGE_ONLY_EXACT_PATHS = new Set([
  '.gitignore',
  'AGENTS.md',
  'README.md'
]);
const MERGE_ONLY_PREFIXES = [
  '.github/',
  'docs/',
  'journals/',
  'manuals/',
  'scripts/',
  'test/'
];

function normalizePath(value) {
  return String(value || '')
    .trim()
    .replaceAll('\\', '/')
    .replace(/^\.\//, '');
}

function isModuleImpactingPath(value) {
  const relativePath = normalizePath(value);
  if (relativePath.startsWith('app/') || MODULE_EXACT_PATHS.has(relativePath)) return true;
  if (MERGE_ONLY_EXACT_PATHS.has(relativePath)) return false;
  if (MERGE_ONLY_PREFIXES.some((prefix) => relativePath.startsWith(prefix))) return false;
  return true;
}

function classifyPaths(values) {
  const paths = [...new Set(values.map(normalizePath).filter(Boolean))].sort();
  const modulePaths = paths.filter(isModuleImpactingPath);
  const mergeOnlyPaths = paths.filter((relativePath) => !isModuleImpactingPath(relativePath));

  return {
    releaseRequired: modulePaths.length > 0,
    modulePaths,
    mergeOnlyPaths
  };
}

function main(args) {
  const values = args.length > 0
    ? args
    : fs.readFileSync(0, 'utf8').split(/\r?\n/);
  process.stdout.write(`${JSON.stringify(classifyPaths(values), null, 2)}\n`);
}

if (require.main === module) {
  main(process.argv.slice(2));
}

module.exports = {
  classifyPaths,
  isModuleImpactingPath,
  normalizePath
};
