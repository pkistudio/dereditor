# DerEditor Developer Guide

Version: 0.1.3
Last updated: 2026-08-13

## 1. Purpose

This guide explains how to consume DerEditor from another application. It covers the reusable Core API, the embeddable browser Viewer, OID resolution, package assets, and integration testing.

DerEditor is currently a CommonJS package with browser-compatible UMD scripts. It has no runtime or development package dependencies and does not require another PkiStudio repository.

For the complete API contract, see the [API specification](../docs/api-specification.md). For end-user operations, see the [user manual](dereditor-user-manual.md).

## 2. Package entry points

| Package subpath | Purpose | Runtime requirement |
| --- | --- | --- |
| `@pkistudio/dereditor` | Core API | JavaScript runtime with `TextEncoder` and `TextDecoder` |
| `@pkistudio/dereditor/core` | Core API alias | Same as Core |
| `@pkistudio/dereditor/viewer` | Viewer API | Safe to import without a DOM; `init()` requires a browser DOM |
| `@pkistudio/dereditor/oid-resolver` | Bundled OID resolver | CommonJS or a compatible bundler |
| `@pkistudio/dereditor/dereditor.ico` | DerEditor application icon asset | Asset resolver, copier, or bundler |
| `@pkistudio/dereditor/pkistudio.ico` | Shared PkiStudio product-family icon asset | Asset resolver, copier, or bundler |

The package is build-free. The published-style package contents include the Core, Viewer, standalone HTML, DerEditor favicon, OID resolver and dictionary, shared PkiStudio icon, specifications, and manuals.

## 3. Using the package before npm publication

The package name and exports are defined, but npm publication is outside the current repository scope. Use a local checkout or a package archive during development.

### 3.1 Install a local checkout

From the consuming project:

```sh
npm install /absolute/path/to/dereditor
```

### 3.2 Install a package archive

From the DerEditor checkout:

```sh
npm pack
```

Then install the generated archive from the consuming project:

```sh
npm install /absolute/path/to/pkistudio-dereditor-0.1.3.tgz
```

Use `npm pack --dry-run` to inspect the files that would be included without creating an archive.

## 4. Core API

Use the Core API for server-side tools, command-line programs, tests, or browser applications that do not need the Viewer UI.

### 4.1 CommonJS

```js
const core = require('@pkistudio/dereditor');

const document = core.parseInput('3003020101');

console.log(document.format); // HEX
console.log(core.getTagName(document.nodes[0])); // SEQUENCE
console.log(core.serializeTree(document.nodes));
```

`@pkistudio/dereditor/core` returns the same Core API instance.

### 4.2 ES Modules

DerEditor is authored as CommonJS. In an ES module environment that provides CommonJS interoperability, use the default import:

```js
import core from '@pkistudio/dereditor';

const result = core.parseAsn1('3003020101');
console.log(result.nodes[0].tagName); // SEQUENCE
```

Do not rely on named ESM imports unless the consuming tool explicitly synthesizes them from CommonJS. The default import is the portable interoperability form.

### 4.3 Parse binary input

`parseInput()` accepts `Uint8Array`, `ArrayBuffer`, TypedArray/DataView instances, and strings.

```js
const fs = require('node:fs');
const core = require('@pkistudio/dereditor/core');

const fileBytes = fs.readFileSync('certificate.der');
const document = core.parseInput(fileBytes);

console.log(document.format);       // DER
console.log(document.bytes.length); // decoded input length
console.log(document.nodes.length); // top-level element count
```

Node.js `Buffer` is an ArrayBuffer view and can be passed directly.

### 4.4 Parse text input

Automatic text detection accepts PEM, headerless Base64, and HEX.

```js
const core = require('@pkistudio/dereditor');

const pemDocument = core.parseInput(`
-----BEGIN TEST-----
MAMCAQE=
-----END TEST-----
`);

const hexDocument = core.parseInput('30 03 02 01 01');
```

To require a specific representation, pass `format`:

```js
const document = core.parseInput('3003020101', { format: 'hex' });
```

Supported values are `auto`, `der`, `ber`, `pem`, `base64`, `headerless-pem`, and `hex`.

### 4.5 Produce JSON-friendly output

Internal parsed nodes contain byte arrays and mutable editing fields. Use `parseAsn1()`, `serializeNode()`, or `serializeTree()` when returning data from an API or storing an inspection result.

```js
const core = require('@pkistudio/dereditor');

const summary = core.parseAsn1('3003020101', {
  includeRawValue: true,
  hexPreviewLength: 48,
  maxDepth: 8
});

console.log(JSON.stringify(summary, null, 2));
```

Serialization options include:

- `maxDepth`
- `oidResolver`
- `oidNames`
- `includeHexPreview`
- `hexPreviewLength`
- `includeRawValue`

### 4.6 Locate and export a subtree

```js
const core = require('@pkistudio/dereditor');

const document = core.parseInput('30060201010401FF');
const integerNode = document.nodes[0].children[0];
const integerDer = core.getNodeBytes(document.nodes, integerNode.id);

console.log(core.toLowerHexString(integerDer)); // 020101
```

Node IDs are assigned during parsing. Treat them as document-session identifiers; they can change after a document is edited and parsed again.

### 4.7 Re-encode parsed nodes

```js
const core = require('@pkistudio/dereditor');

const document = core.parseInput('3003020101');
const encoded = core.encodeNodes(document.nodes);

console.log(core.bytesEqual(encoded, document.bytes)); // true
```

`parseInput()` performs this round-trip comparison by default. Use `validateRoundTrip: false` only when the application deliberately accepts a parse result that does not preserve the original encoding exactly.

### 4.8 Handle Core errors

Parsing and conversion failures throw `Error` objects. Stable machine-readable error codes are not currently provided.

```js
try {
  core.parseInput('not encoded ASN.1');
} catch (error) {
  console.error(`Could not parse input: ${error.message}`);
}
```

Do not expose raw error messages to an untrusted HTML context without escaping them.

## 5. Embedding the Viewer with script tags

Script-tag integration is the simplest option for a build-free browser application.

### 5.1 Automatic initialization

Serve or copy `dereditor-core.js`, `dereditor.js`, and `oids.json` from `app/static/` into a web-accessible directory.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Embedded DerEditor</title>
  </head>
  <body>
    <div id="dereditor"></div>
    <script src="/vendor/dereditor-core.js" defer></script>
    <script src="/vendor/dereditor.js" defer></script>
  </body>
</html>
```

The Viewer automatically initializes when it finds one of these mount selectors:

```text
[data-dereditor-mount]
[data-dereditor]
#dereditor
```

The Core script must load before the Viewer script. Script-tag integration exposes `window.DerEditorCore` and `window.DerEditor`.

### 5.2 Manual initialization

Disable automatic initialization on the Viewer script and call `init()` after the DOM is ready:

```html
<div id="certificate-viewer"></div>

<script src="/vendor/dereditor-core.js" defer></script>
<script
  src="/vendor/dereditor.js"
  data-dereditor-auto-init="false"
  defer
></script>
<script>
  window.addEventListener('DOMContentLoaded', () => {
    const instance = window.DerEditor.init({
      mount: '#certificate-viewer',
      editable: false,
      oidUrl: '/vendor/oids.json',
      newWindowUrl: '/dereditor-viewer.html'
    });

    instance.loadBytes(
      new Uint8Array([0x30, 0x03, 0x02, 0x01, 0x01]),
      'Loaded certificate data.'
    );
  });
</script>
```

The returned instance controls only that Viewer mount.

## 6. Embedding the Viewer through a module toolchain

The Viewer entry point is CommonJS. A compatible bundler can consume it through `require()` or CommonJS default-import interoperability.

### 6.1 CommonJS/bundler example

Use a mount ID that does not match the automatic selectors when the application will call `init()` itself.

```html
<div id="certificate-viewer"></div>
```

```js
const viewer = require('@pkistudio/dereditor/viewer');
const oidResolver = require('@pkistudio/dereditor/oid-resolver');

window.addEventListener('DOMContentLoaded', () => {
  const instance = viewer.init({
    mount: '#certificate-viewer',
    editable: true,
    oidResolver: oidResolver.create({
      '1.2.3.4.5': 'Example Custom Extension'
    }),
    newWindowUrl: '/dereditor-viewer.html'
  });

  instance.loadBytes('3003020101', 'Loaded HEX data.');
});
```

The Viewer entry point loads the same Core instance exposed as `viewer.core`.

### 6.2 ES module interoperability

```js
import viewer from '@pkistudio/dereditor/viewer';
import oidResolver from '@pkistudio/dereditor/oid-resolver';

const instance = viewer.init({
  mount: '#certificate-viewer',
  oidResolver
});
```

Whether non-JavaScript assets and CommonJS packages can be imported directly depends on the bundler. Check the toolchain's CommonJS and asset-loader configuration.

### 6.3 DOM-free import safety

Importing or requiring the Viewer does not initialize a DOM and is safe during Node-like module evaluation:

```js
const viewer = require('@pkistudio/dereditor/viewer');

console.log(viewer.version);
console.log(viewer.core.VERSION);
```

Calling `viewer.init()` without a browser DOM throws an explicit error.

## 7. Viewer initialization options

```js
const instance = viewer.init({
  mount: '#certificate-viewer',
  shadowRoot: true,
  fullscreen: false,
  editable: true,
  oidResolver: customResolver,
  oidUrl: '/vendor/oids.json',
  newWindowUrl: '/dereditor-viewer.html'
});
```

| Option | Default | Guidance |
| --- | --- | --- |
| `mount` | Automatic selector lookup | Pass a selector, Element, or ShadowRoot |
| `shadowRoot` | `true` | Keep enabled to isolate Viewer CSS from the host application |
| `fullscreen` | `false` | Enable for a standalone full-page Viewer |
| `editable` | `true` | Set to `false` when the host application must prevent document changes |
| `oidResolver` | None | Function, resolver object, or OID-name map |
| `oidNames` | None | OID-name map; an alternative to `oidResolver` |
| `oidUrl` | `oids.json` | URL fetched only when no resolver or names map is supplied |
| `newWindowUrl` | Current page URL | URL of a compatible Viewer page used by node new-window actions |

When a host passes `oidResolver` or `oidNames`, the Viewer does not fetch `oidUrl`.

### Shadow DOM considerations

With the default `shadowRoot: true`, `instance.root` is the open ShadowRoot and `instance.mount` is its host element. Query Viewer elements through `instance.root`, not through `document.querySelector()`.

```js
const notice = instance.root.querySelector('#fileNotice');
```

The internal DOM and CSS class names are not public API. Prefer the instance methods for application logic.

## 8. Viewer instance lifecycle

### 8.1 Load data

```js
instance.loadBytes(
  new Uint8Array([0x30, 0x03, 0x02, 0x01, 0x01]),
  'Loaded DER.'
);
```

Despite its name, `loadBytes()` accepts the same binary and string inputs as Core `parseInput()`. Parsing errors are thrown to the caller.

### 8.2 Export one node

```js
const nodeDer = instance.getNodeBytes(nodeId);
```

The returned value is a `Uint8Array` containing the selected node and its complete subtree. The node ID must belong to the currently loaded document.

### 8.3 Change editing mode

```js
instance.setEditable(false);
instance.setEditable(true);
```

Read-only mode disables editing, insertion, addition, deletion, and saving. Navigation, copying, new-window actions, Close, and About remain available.

### 8.4 Close the document

```js
instance.close();
```

`close()` clears the current document and resets the Viewer. It does not remove the Viewer UI or detach its window-level event listeners. The current API does not provide an instance-destruction method, so avoid repeatedly initializing the same mount.

## 9. OID resolution

### 9.1 Use the bundled resolver

```js
const oidResolver = require('@pkistudio/dereditor/oid-resolver');

console.log(oidResolver.resolve('1.2.840.113549'));
```

### 9.2 Add or override names

```js
const oidResolver = require('@pkistudio/dereditor/oid-resolver');

const resolver = oidResolver.create({
  '1.2.3.4.5': 'Example Custom Extension',
  '1.2.840.113549': 'Application-specific RSA name'
});
```

Custom names override bundled names. Resolver instances are frozen and expose `names`, `resolve(oid)`, and `create(nextNames)`.

### 9.3 Use a resolver with Core

```js
const core = require('@pkistudio/dereditor');
const oidResolver = require('@pkistudio/dereditor/oid-resolver');

const document = core.parseInput('06042A030405');
const tree = core.serializeTree(document.nodes, {
  oidResolver: oidResolver.create({
    '1.2.3.4.5': 'Example Custom Extension'
  })
});

console.log(tree[0].oidName);
```

### 9.4 Use a resolver with the Viewer

```js
const instance = viewer.init({
  mount: '#certificate-viewer',
  oidResolver: resolver
});
```

For build-free script-tag integration, the Viewer normally fetches `oids.json` from `oidUrl`. Failure to load it produces a warning but does not prevent parsing or editing.

## 10. Icon assets

The package exposes the DerEditor application icon as `@pkistudio/dereditor/dereditor.ico` and the shared product-family icon as `@pkistudio/dereditor/pkistudio.ico` for consuming applications.

### 10.1 Resolve from CommonJS

```js
const dereditorIconPath = require.resolve('@pkistudio/dereditor/dereditor.ico');
const pkistudioIconPath = require.resolve('@pkistudio/dereditor/pkistudio.ico');
```

### 10.2 Resolve from an ES module

```js
const dereditorIconUrl = import.meta.resolve('@pkistudio/dereditor/dereditor.ico');
const pkistudioIconUrl = import.meta.resolve('@pkistudio/dereditor/pkistudio.ico');
```

### 10.3 Use with a bundler

An asset-aware bundler may support a URL import such as:

```js
import dereditorIconUrl from '@pkistudio/dereditor/dereditor.ico';

document.querySelector('link[rel="icon"]').href = dereditorIconUrl;
```

Use `@pkistudio/dereditor/pkistudio.ico` instead when the consuming application should display the shared PkiStudio icon. The exact syntax depends on the bundler. The `.ico` files are binary data and must not be executed with native `require()`.

## 11. New-window integration

Node actions can open a subtree or encapsulated ASN.1 data in a new Viewer window. Set `newWindowUrl` to a page that:

- Is served from the same origin when using the built-in `localStorage` transfer.
- Loads compatible DerEditor Core and Viewer scripts.
- Allows the Viewer to initialize on page load.
- Accepts temporary `subtree` or `expand` query parameters generated by DerEditor.

The transfer payload is Base64-encoded and stored under a temporary `localStorage` key. The receiving Viewer removes the key after reading it. The browser must allow popups and storage for the origin.

## 12. Security and privacy integration notes

- DerEditor performs document parsing and editing in the browser.
- The included server handles static files only.
- Do not add automatic document uploads around the Viewer without clearly changing the host application's privacy statement.
- Clipboard reads require a secure context and user/browser permission.
- New-window transfers use same-origin browser storage.
- Treat ASN.1 content, decoded strings, OID labels, filenames, and error messages as untrusted data in surrounding application code.
- The Viewer escapes values before inserting them into its HTML output, but host applications remain responsible for their own rendering.

## 13. Integration testing

### 13.1 Core contract test

```js
const assert = require('node:assert/strict');
const core = require('@pkistudio/dereditor');

const document = core.parseInput('3003020101');

assert.equal(core.getTagName(document.nodes[0]), 'SEQUENCE');
assert.equal(core.describeValue(document.nodes[0].children[0]), '1');
assert.equal(core.toLowerHexString(document.encodedBytes), '3003020101');
```

### 13.2 Viewer smoke test checklist

In the target browser environment, verify:

1. Core and Viewer scripts or modules load without network errors.
2. `init()` returns an instance with `loadBytes`, `getNodeBytes`, `setEditable`, and `close`.
3. `3003020101` renders as a SEQUENCE containing INTEGER `1`.
4. Editable mode can change the INTEGER to `2` and export `3003020102`.
5. Read-only mode disables document-changing actions.
6. OID data loads from the configured resolver or URL.
7. Clipboard and new-window behavior works under the deployment origin's security policy.
8. No console errors or failed asset requests occur.

### 13.3 Checks in the DerEditor repository

Before integrating a new revision, run:

```sh
npm test
npm run check
npm pack --dry-run
```

## 14. Compatibility boundaries

The supported integration surface consists of:

- Package entry points declared in `package.json`.
- Browser globals documented in the API specification.
- Core exports and data structures documented in the API specification.
- Viewer initialization options and instance members documented in the API specification.
- The OID Resolver exports.
- The exported icon subpaths.

The following are internal and should not be treated as stable integration contracts:

- Viewer DOM structure, element IDs, and CSS class names.
- Internal editing-dialog functions.
- Temporary `localStorage` key format.
- Exact human-readable error messages.
- Node IDs across editing or reload operations.

DerEditor does not currently ship TypeScript declaration files or a native ESM build. Consumers that require those artifacts should add local type declarations or CommonJS interoperability at their application boundary until dedicated package artifacts are introduced.

## 15. Related documentation

- [API specification](../docs/api-specification.md)
- [Feature specification](../docs/feature-specification.md)
- [User manual](dereditor-user-manual.md)
- [Repository README](../README.md)
