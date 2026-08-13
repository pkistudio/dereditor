const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const core = require('../app/static/dereditor-core.js');
const packageJson = require('../package.json');
const packageLock = require('../package-lock.json');
const viewer = require('../app/static/dereditor.js');
const exportedCore = require('@pkistudio/dereditor');
const exportedCoreAlias = require('@pkistudio/dereditor/core');
const exportedViewer = require('@pkistudio/dereditor/viewer');
const oidResolver = require('@pkistudio/dereditor/oid-resolver');

const rootDir = path.join(__dirname, '..');

test('parses and serializes a minimal DER document', () => {
  const document = core.parseInput(new Uint8Array([0x30, 0x03, 0x02, 0x01, 0x01]));

  assert.equal(document.format, 'DER');
  assert.equal(document.nodes.length, 1);
  assert.equal(core.getTagName(document.nodes[0]), 'SEQUENCE');
  assert.equal(core.getTagName(document.nodes[0].children[0]), 'INTEGER');
  assert.deepEqual(Array.from(core.encodeNodes(document.nodes)), [0x30, 0x03, 0x02, 0x01, 0x01]);
});

test('gets DER bytes for a node subtree by id', () => {
  const document = core.parseInput(new Uint8Array([0x30, 0x06, 0x02, 0x01, 0x01, 0x04, 0x01, 0xff]));
  const sequenceNode = document.nodes[0];
  const integerNode = sequenceNode.children[0];

  assert.deepEqual(Array.from(core.getNodeBytes(document.nodes, sequenceNode.id)), [0x30, 0x06, 0x02, 0x01, 0x01, 0x04, 0x01, 0xff]);
  assert.deepEqual(Array.from(core.getNodeBytes(document.nodes, integerNode.id)), [0x02, 0x01, 0x01]);
});

test('detects HEX text input in auto mode', () => {
  const summary = core.parseAsn1('3003020101');

  assert.equal(summary.format, 'HEX');
  assert.equal(summary.length, 5);
  assert.equal(summary.nodes[0].tagName, 'SEQUENCE');
  assert.equal(summary.nodes[0].children[0].value, '1');
});

test('decodes PEM text input', () => {
  const pem = [
    '-----BEGIN TEST-----',
    core.bytesToBase64(new Uint8Array([0x30, 0x03, 0x02, 0x01, 0x01])),
    '-----END TEST-----'
  ].join('\n');
  const document = core.parseInput(pem);

  assert.equal(document.format, 'PEM');
  assert.equal(document.nodes[0].tagNumber, 16);
});

test('serializes OID comments with a supplied OID map', () => {
  const oidBytes = core.encodeOid('1.2.840.113549');
  const oidNode = core.parseInput(new Uint8Array([0x06, oidBytes.length, ...oidBytes])).nodes[0];
  const serialized = core.serializeNode(oidNode, { oidNames: { '1.2.840.113549': 'rsadsi' } });

  assert.equal(serialized.value, '1.2.840.113549');
  assert.equal(serialized.oidName, 'rsadsi');
});

test('serializes OID comments with a supplied OID resolver', () => {
  const oidBytes = core.encodeOid('1.2.3.4.5');
  const oidNode = core.parseInput(new Uint8Array([0x06, oidBytes.length, ...oidBytes])).nodes[0];
  const resolver = oidResolver.create({ '1.2.3.4.5': 'custom test oid' });
  const serialized = core.serializeNode(oidNode, { oidResolver: resolver });

  assert.equal(serialized.value, '1.2.3.4.5');
  assert.equal(serialized.oidName, 'custom test oid');
});

test('exports an OID resolver with bundled names and custom overrides', () => {
  assert.equal(oidResolver.resolve('1.2.840.113549'), 'RSA Data Security inc.,');

  const resolver = oidResolver.create({
    '1.2.840.113549': 'custom rsadsi',
    '1.2.3.4.5': 'custom oid'
  });

  assert.equal(resolver.resolve('1.2.840.113549'), 'custom rsadsi');
  assert.equal(resolver.resolve('1.2.3.4.5'), 'custom oid');
  assert.equal(resolver.resolve('1.2.3.4.6'), '');
});

test('keeps public version metadata in sync', () => {
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');
  const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
  const featureSpecification = fs.readFileSync(path.join(rootDir, 'docs/feature-specification.md'), 'utf8');
  const apiSpecification = fs.readFileSync(path.join(rootDir, 'docs/api-specification.md'), 'utf8');
  const userManual = fs.readFileSync(path.join(rootDir, 'manuals/dereditor-user-manual.md'), 'utf8');
  const developerGuide = fs.readFileSync(path.join(rootDir, 'manuals/dereditor-developer-guide.md'), 'utf8');
  const viewerVersion = viewerSource.match(/const APP_VERSION = '([^']+)'/)[1];
  const readmeVersion = readme.match(/^Current version: (\S+)$/m)[1];
  const featureVersion = featureSpecification.match(/^Version: (\S+)[ \t]*$/m)[1];
  const apiVersion = apiSpecification.match(/^Version: (\S+)[ \t]*$/m)[1];
  const manualVersion = userManual.match(/^Version: (\S+)[ \t]*$/m)[1];
  const developerGuideVersion = developerGuide.match(/^Version: (\S+)[ \t]*$/m)[1];

  assert.equal(core.VERSION, packageJson.version);
  assert.equal(viewerVersion, packageJson.version);
  assert.equal(readmeVersion, packageJson.version);
  assert.equal(featureVersion, packageJson.version);
  assert.equal(apiVersion, packageJson.version);
  assert.equal(manualVersion, packageJson.version);
  assert.equal(developerGuideVersion, packageJson.version);
});

test('uses DerEditor naming throughout the user manual', () => {
  const userManual = fs.readFileSync(path.join(rootDir, 'manuals/dereditor-user-manual.md'), 'utf8');

  assert.match(userManual, /^# DerEditor User Manual$/m);
  assert.doesNotMatch(userManual, /PkiStudioJS|pkistudiojs|window\.PkiStudio\b|data-pkistudio\b/);
  for (const label of [
    'Load',
    'Save',
    'Close',
    'Tools',
    'About',
    'Edit',
    'Insert before',
    'Add',
    'Delete',
    'Send to'
  ]) {
    assert.ok(userManual.includes('`' + label + '`'), `Viewer action ${label} is undocumented`);
  }
});

test('documents package consumption in the developer guide', () => {
  const developerGuide = fs.readFileSync(path.join(rootDir, 'manuals/dereditor-developer-guide.md'), 'utf8');

  assert.match(developerGuide, /^# DerEditor Developer Guide$/m);
  assert.doesNotMatch(developerGuide, /PkiStudioJS|pkistudiojs|window\.PkiStudio\b|data-pkistudio\b/);
  for (const packageSubpath of Object.keys(packageJson.exports)) {
    const documentedSubpath = packageSubpath === '.'
      ? '@pkistudio/dereditor'
      : `@pkistudio/dereditor${packageSubpath.slice(1)}`;
    assert.ok(developerGuide.includes(documentedSubpath), `Package subpath ${documentedSubpath} is undocumented`);
  }
  for (const integrationTerm of ['CommonJS', 'ES Modules', 'script tags', 'viewer.init', 'oidResolver', 'require.resolve', 'import.meta.resolve']) {
    assert.ok(developerGuide.includes(integrationTerm), `Integration topic ${integrationTerm} is undocumented`);
  }
  assert.ok(packageJson.files.includes('docs'));
  assert.ok(packageJson.files.includes('manuals'));
});

test('documents every public API export', () => {
  const apiSpecification = fs.readFileSync(path.join(rootDir, 'docs/api-specification.md'), 'utf8');

  for (const name of Object.keys(core)) {
    assert.ok(apiSpecification.includes('`' + name), `Core export ${name} is undocumented`);
  }
  for (const name of Object.keys(viewer)) {
    assert.ok(apiSpecification.includes('`' + name), `Viewer export ${name} is undocumented`);
  }
  for (const name of Object.keys(oidResolver)) {
    assert.ok(apiSpecification.includes('`' + name), `OID resolver export ${name} is undocumented`);
  }
});

test('loads the viewer entry point without a browser DOM', () => {
  assert.equal(exportedCore, core);
  assert.equal(exportedCoreAlias, core);
  assert.equal(exportedViewer, viewer);
  assert.equal(typeof viewer.init, 'function');
  assert.equal(typeof viewer.autoInit, 'function');
  assert.equal(viewer.version, packageJson.version);
  assert.equal(viewer.core, core);
});

test('loads the viewer and its Core dependency in an isolated process', () => {
  const viewerPath = path.join(rootDir, 'app/static/dereditor.js');
  const corePath = path.join(rootDir, 'app/static/dereditor-core.js');
  const script = `
    const viewer = require(${JSON.stringify(viewerPath)});
    const core = require(${JSON.stringify(corePath)});
    process.stdout.write(JSON.stringify({
      hasCore: Boolean(viewer.core),
      sameCore: viewer.core === core,
      version: viewer.core?.VERSION
    }));
  `;
  const result = JSON.parse(execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }));

  assert.deepEqual(result, {
    hasCore: true,
    sameCore: true,
    version: packageJson.version
  });
});

test('delegates shared DER processing to the Core module', () => {
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');

  assert.match(viewerSource, /require\('\.\/dereditor-core\.js'\)/);
  assert.match(viewerSource, /core\.parseInput\(bytes\)/);
  assert.doesNotMatch(viewerSource, /function parseElements\(/);
  assert.doesNotMatch(viewerSource, /function encodeNodes\(/);
  assert.doesNotMatch(viewerSource, /function decodePem\(/);
  assert.doesNotMatch(viewerSource, /function describeValue\(/);
});

test('has no package dependencies', () => {
  assert.equal(packageJson.dependencies, undefined);
  assert.equal(packageJson.devDependencies, undefined);
  assert.equal(packageJson.optionalDependencies, undefined);
  assert.equal(packageJson.peerDependencies, undefined);
  assert.deepEqual(Object.keys(packageLock.packages), ['']);
});

test('exports the shared PkiStudio icon as a package asset', () => {
  const iconPath = require.resolve('@pkistudio/dereditor/pkistudio.ico');
  const iconBytes = fs.readFileSync(iconPath);

  assert.equal(iconPath, path.join(rootDir, 'pkistudio.ico'));
  assert.equal(packageJson.exports['./pkistudio.ico'], './pkistudio.ico');
  assert.ok(packageJson.files.includes('pkistudio.ico'));
  assert.equal(iconBytes.length, 24542);
  assert.deepEqual(Array.from(iconBytes.subarray(0, 4)), [0x00, 0x00, 0x01, 0x00]);
});

test('exports the DerEditor icon as a package asset', () => {
  const iconPath = require.resolve('@pkistudio/dereditor/dereditor.ico');
  const iconBytes = fs.readFileSync(iconPath);

  assert.equal(iconPath, path.join(rootDir, 'app/static/dereditor.ico'));
  assert.equal(packageJson.exports['./dereditor.ico'], './app/static/dereditor.ico');
  assert.ok(packageJson.files.includes('app/static/dereditor.ico'));
  assert.equal(iconBytes.length, 24542);
  assert.deepEqual(Array.from(iconBytes.subarray(0, 4)), [0x00, 0x00, 0x01, 0x00]);
});

test('uses DerEditor names for browser globals and integration hooks', () => {
  const coreSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor-core.js'), 'utf8');
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');
  const resolverSource = fs.readFileSync(path.join(rootDir, 'app/static/oid-resolver.js'), 'utf8');
  const indexSource = fs.readFileSync(path.join(rootDir, 'app/static/index.html'), 'utf8');
  const combinedSource = `${coreSource}\n${viewerSource}\n${resolverSource}\n${indexSource}`;

  assert.equal(globalThis.DerEditorCore, core);
  assert.match(coreSource, /root\.DerEditorCore = api/);
  assert.match(viewerSource, /root\.DerEditor = api/);
  assert.match(resolverSource, /root\.DerEditorOidResolver = api/);
  assert.match(indexSource, /id="dereditor"/);
  assert.match(indexSource, /href="dereditor\.ico"/);
  assert.doesNotMatch(combinedSource, /PkiStudio|pkistudiojs|pkistudio-core|data-pkistudio|#pkistudio/);
});

test('documents editable viewer mode controls', () => {
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');
  const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');

  assert.match(viewerSource, /let editable = options\.editable !== false;/);
  assert.match(viewerSource, /function setEditable\(nextEditable\) \{/);
  assert.match(viewerSource, /root: scope,\s+setEditable/);
  assert.match(readme, /editable: false/);
  assert.match(readme, /setEditable\(false\)/);
});

test('documents DER inspector tag editing controls', () => {
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');
  const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');

  assert.match(viewerSource, /function validateNodeIdentifier\(node\) \{/);
  assert.match(viewerSource, /function updateNodeIdentifier\(nodeId\) \{/);
  assert.match(viewerSource, /PrintableString contains unsupported characters/);
  assert.match(viewerSource, /input\[name="derClass"\]/);
  assert.match(viewerSource, /\.der-value-preview\.der-value-error/);
  assert.match(viewerSource, /submitButton\.disabled = isError \|\| !editable/);
  assert.match(readme, /identifier class and tag index/);
  assert.match(readme, /validates the current content against the selected universal tag/);
});

test('uses the configured new-window viewer URL when opening selected nodes', () => {
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');

  assert.match(
    viewerSource,
    /function createNewWindowUrl\(\) \{\s+return new URL\(options\.newWindowUrl \|\| window\.location\.href, window\.location\.href\);\s+\}/
  );
  assert.equal(viewerSource.match(/createNewWindowUrl\(\)/g).length, 3);
});

test('disables document actions until data is loaded', () => {
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');

  assert.match(viewerSource, /data-action="toggle-save-menu"[^>]* disabled>Save/);
  assert.match(viewerSource, /data-action="save-der-file"[^>]* disabled>to File as DER/);
  assert.match(viewerSource, /data-action="close" disabled>Close/);
  assert.match(viewerSource, /data-action="toggle-tools-menu"[^>]*>Tools/);
  assert.match(viewerSource, /data-action="expand-all"[^>]* disabled>Expand All/);
  assert.match(viewerSource, /data-action="collapse-all"[^>]* disabled>Collapse All/);
  assert.match(viewerSource, /function updateDocumentActionControls\(\) \{\s+const disabled = currentBytes === null;/);
});

test('keeps node context submenus under click-controlled state', () => {
  const viewerSource = fs.readFileSync(path.join(rootDir, 'app/static/dereditor.js'), 'utf8');

  assert.match(viewerSource, /\.context-menu-group\.submenu-open \.node-context-submenu \{\s+display: block;/);
  assert.match(viewerSource, /button\.classList\.contains\('context-submenu-trigger'\)[\s\S]+setContextSubmenuOpen\(isOpen \? null : group\);/);
  assert.doesNotMatch(viewerSource, /nodeContextMenu\.addEventListener\('pointerover'/);
  assert.doesNotMatch(viewerSource, /nodeContextMenu\.addEventListener\('focusin'/);
  assert.doesNotMatch(viewerSource, /\.context-menu-group:(?:hover|focus-within) \.node-context-submenu/);
});

test('reports a clear error when initializing the viewer without a browser DOM', () => {
  assert.throws(
    () => viewer.init(),
    /DerEditor viewer requires a browser DOM/
  );
});
