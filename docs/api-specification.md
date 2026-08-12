# DerEditor API Specification

Version: 0.1.3
Last updated: 2026-08-12

## 1. Overview

DerEditor provides a reusable Core API, a browser Viewer API, and an OID Resolver API. The Core and OID Resolver support CommonJS. Importing the Viewer through CommonJS does not require a DOM; a browser DOM is required only when `init()` is called.

| Entry point | Contents |
| --- | --- |
| `@pkistudio/dereditor` | Core API |
| `@pkistudio/dereditor/core` | Core API alias |
| `@pkistudio/dereditor/viewer` | Viewer API |
| `@pkistudio/dereditor/oid-resolver` | OID Resolver API |
| `@pkistudio/dereditor/pkistudio.ico` | Shared PkiStudio product-family icon asset |

When loaded as browser scripts, the modules expose the following globals:

| Script | Global |
| --- | --- |
| `dereditor-core.js` | `window.DerEditorCore` |
| `dereditor.js` | `window.DerEditor` |
| `oid-resolver.js` | `window.DerEditorOidResolver` |

For script-tag use, load `dereditor-core.js` before `dereditor.js`.

```html
<div id="dereditor"></div>
<script src="dereditor-core.js"></script>
<script src="dereditor.js"></script>
```

### 1.1 Package asset

The PkiStudio product-family icon is included in the package and exported through the stable `@pkistudio/dereditor/pkistudio.ico` subpath. A CommonJS consumer can resolve its installed filesystem location without attempting to execute the binary file:

```js
const pkistudioIconPath = require.resolve('@pkistudio/dereditor/pkistudio.ico');
```

A bundler with binary asset support can import or copy the same subpath according to its asset-loading rules. Native CommonJS `require()` does not execute `.ico` files; use `require.resolve()` or the consuming tool's asset mechanism.

## 2. Core API

### 2.1 Basic example

```js
const core = require('@pkistudio/dereditor');

const document = core.parseInput('3003020101');
const integer = document.nodes[0].children[0];

console.log(document.format);                  // HEX
console.log(core.describeValue(integer));      // 1
console.log(core.getNodeBytes(document.nodes, integer.id));
```

### 2.2 Constants

#### `VERSION`

The package and Core API version string. The current value is `0.1.3`.

#### `CLASS_NAMES`

An array that maps tag class numbers to display names.

```js
['Universal', 'Application', 'Context-specific', 'Private']
```

#### `UNIVERSAL_TAGS`

An object that maps supported Universal tag numbers to names. It includes BOOLEAN, INTEGER, BIT STRING, OCTET STRING, NULL, OBJECT IDENTIFIER, ENUMERATED, string types, time types, SEQUENCE, and SET.

### 2.3 Input and parsing

#### `decodeInput(input, options?)`

Converts input to a byte sequence.

```ts
decodeInput(input, options?) => {
  bytes: Uint8Array,
  format: string
}
```

`input` accepts a string, `Uint8Array`, `ArrayBuffer`, or an ArrayBuffer view such as a TypedArray or DataView.

`options.format` accepts the following values:

| Value | Processing |
| --- | --- |
| `auto` or omitted | Detect the format from the content |
| `der` | Process as raw bytes; strings are UTF-8 encoded |
| `ber` | Process as raw bytes; strings are UTF-8 encoded |
| `pem` | Decode PEM |
| `base64` | Decode Base64 and validate the result as ASN.1 |
| `headerless-pem` | Decode headerless Base64 and validate the result as ASN.1 |
| `hex` | Decode HEX |

The returned `format` identifies the detected representation and is one of `DER`, `PEM`, `headerless PEM`, or `HEX`. The `base64` option also returns `headerless PEM`; raw BER input returns `DER`.

#### `parseInput(input, options?)`

The primary API for input decoding, ASN.1 parsing, node ID assignment, and round-trip validation.

```ts
parseInput(input, options?) => ParsedDocument
```

`options.format` is the same as for `decodeInput()`. `options.validateRoundTrip` defaults to `true`; set it to `false` to skip comparison between the input and its re-encoded result.

#### `parseElements(bytes, offset?, end?, depth?)`

A low-level API that parses ASN.1 elements in the specified byte range and returns an internal node array.

```ts
parseElements(bytes, offset = 0, end = bytes.length, depth = 0) => ParsedNode[]
```

This API does not assign node IDs. Use `parseInput()` for normal document loading.

#### `parseAsn1(input, options?)`

Parses input and returns a serialized tree suitable for conversion to JSON.

```ts
parseAsn1(input, options?) => {
  format: string,
  length: number,
  nodes: SerializedNode[]
}
```

The same object can contain both input options and the options supported by `serializeTree()`.

#### `decodePem(text)`

Decodes one or more PEM blocks and returns a `Uint8Array` containing their concatenated contents. Header lines inside a PEM block are ignored. Invalid or empty PEM input causes an exception.

#### `decodeHeaderlessPem(text)`

Decodes Base64 text without a PEM header. It validates both the Base64 representation and that the result can be parsed as one or more ASN.1 elements.

#### `isPemText(text)`

Returns `true` when the string appears to be PEM text containing a `BEGIN` line.

### 2.4 Byte and text representations

| API | Return value | Description |
| --- | --- | --- |
| `base64ToBytes(base64)` | `Uint8Array` | Converts a Base64 string to bytes |
| `bytesToBase64(bytes)` | `string` | Converts bytes to a Base64 string |
| `hexToBytes(text, options?)` | `Uint8Array` | Converts an even number of HEX digits after removing whitespace |
| `toLowerHexString(bytes)` | `string` | Lowercase HEX without separators |
| `toCompactHex(bytes, maxLength?)` | `string` | Uppercase HEX without separators; truncates after 42 bytes by default |
| `toHex(bytes, maxLength?)` | `string` | Space-separated uppercase HEX; truncates after 32 bytes by default |
| `decodeAscii(bytes)` | `string` | Decodes bytes as UTF-8 text |
| `decodeBmpString(bytes)` | `string` | Decodes BMPString in 2-byte big-endian units |
| `bytesEqual(left, right)` | `boolean` | Compares two byte sequences |
| `concatBytes(parts)` | `Uint8Array` | Concatenates multiple byte sequences in order |

`hexToBytes()` rejects empty input by default. `{ allowEmpty: true }` permits an empty `Uint8Array`.

### 2.5 OIDs

#### `decodeOid(bytes)`

Converts OBJECT IDENTIFIER value bytes to a dotted-decimal string.

#### `encodeOid(text)`

Converts a dotted-decimal OID to value bytes. Each arc must be a safely representable non-negative integer. The first arc is limited to 0 through 2. When the first arc is 0 or 1, the second arc is limited to 0 through 39.

#### `resolveOid(oid, oidNames?)`

Returns the name associated with an OID, or an empty string when unresolved. `oidNames` can be any of the following:

- A function in the form `(oid) => name`
- A resolver object with a `resolve(oid)` method
- An object whose keys are dotted OIDs and whose values are names

### 2.6 Node lookup, values, and encoding

| API | Return value | Description |
| --- | --- | --- |
| `flattenNodes(nodes)` | `ParsedNode[]` | Flattens nodes into depth-first order |
| `findNodeById(nodes, nodeId)` | `ParsedNode \| null` | Finds a node by comparing its ID as a string |
| `getNodeBytes(nodes, nodeId)` | `Uint8Array` | Re-encodes the selected node and subtree; throws if not found |
| `getNodeValueBytes(node)` | `Uint8Array` | Gets the value bytes of a primitive or encapsulated node |
| `getTagName(node)` | `string` | Gets a Universal tag name or a class/tag-number display name |
| `describeValue(node)` | `string` | Gets a human-readable value representation based on the tag |
| `encodeNode(node)` | `Uint8Array` | Encodes one node and its subtree as DER/BER |
| `encodeNodes(nodes)` | `Uint8Array` | Encodes multiple top-level nodes in order |

`encodeNode()` preserves a constructed value with `node.indefinite === true` by using an indefinite length and EndOfContent marker. Encapsulated BIT STRING and OCTET STRING values are reconstructed from their child nodes.

### 2.7 Serialization

#### `serializeNode(node, options?, depth?)`

Converts an internal node to a `SerializedNode` suitable for JSON conversion.

#### `serializeTree(nodes, options?)`

Applies `serializeNode()` to an array of nodes.

Both APIs support the following options:

| Option | Default | Description |
| --- | ---: | --- |
| `maxDepth` | `Infinity` | Maximum depth at which children are included |
| `oidResolver` | None | Function, resolver, or OID name map |
| `oidNames` | None | OID name map used when `oidResolver` is not specified |
| `includeHexPreview` | `true` | Include `hexPreview` for primitive values |
| `hexPreviewLength` | `72` | Maximum number of bytes in the HEX preview |
| `includeRawValue` | `false` | Include the complete value as `valueHex` |

When children are omitted because `maxDepth` has been reached, `childrenTruncated` contains the number of omitted direct children.

### 2.8 Data structures

#### `ParsedDocument`

```ts
interface ParsedDocument {
  format: string;
  bytes: Uint8Array;
  encodedBytes: Uint8Array;
  nodes: ParsedNode[];
}
```

`bytes` contains the input immediately after decoding. `encodedBytes` contains the re-encoded parse result.

#### `ParsedNode`

```ts
interface ParsedNode {
  id?: string;
  tagClass: 0 | 1 | 2 | 3;
  tagNumber: number;
  constructed: boolean;
  offset: number;
  start: number;
  headerLength: number;
  length: number;
  valueStart: number;
  valueEnd: number;
  end: number;
  depth: number;
  indefinite: boolean;
  encapsulated: boolean;
  children: ParsedNode[];
  valueBytes: Uint8Array;
  dirty: boolean;
  validationError: string;
}
```

`id` is a string assigned throughout a document by `parseInput()`. It changes after editing and re-parsing. `offset` is the offset immediately after the identifier. `length` is the value length; for an indefinite-length value, it is the parsed value range excluding EndOfContent. Nodes are mutable plain objects used by the Viewer editing operations.

#### `SerializedNode`

The required fields are `id`, `tagName`, `tagClass`, `tagClassName`, `tagNumber`, `constructed`, `start`, `headerLength`, `length`, `valueStart`, `valueEnd`, `end`, `indefinite`, `encapsulated`, and `value`.

Depending on the node contents and options, the result can also contain `oidName`, `hexPreview`, `valueHex`, `children`, and `childrenTruncated`.

## 3. Viewer API

### 3.1 Exports

```js
const viewer = require('@pkistudio/dereditor/viewer');
```

| Property | Description |
| --- | --- |
| `version` | Viewer version string |
| `core` | Core API used by the Viewer; in CommonJS it is the same instance as the Core entry point |
| `init(options?)` | Initializes a Viewer |
| `autoInit()` | Finds the default mount and initializes it at most once |

### 3.2 `init(options?)`

Initializes the Viewer and returns a `ViewerInstance`. It throws when no DOM is available, the mount cannot be resolved, or the Core module has not been loaded.

| Option | Default | Description |
| --- | --- | --- |
| `mount` | Automatic lookup | CSS selector, Element, or ShadowRoot |
| `shadowRoot` | `true` | Render directly into the mount when `false` |
| `fullscreen` | `false` | Expand the page for a full-page Viewer |
| `editable` | `true` | Allow editing, insertion, deletion, and saving |
| `oidResolver` | None | Function, resolver, or OID name map |
| `oidNames` | None | OID name map |
| `oidUrl` | `oids.json` | URL of the asynchronously loaded OID name JSON |
| `newWindowUrl` | Current URL | URL of the Viewer used to open selected nodes |

When `mount` is omitted, the Viewer searches for `[data-dereditor-mount]`, `[data-dereditor]`, and `#dereditor` in that order. By default, it creates an open Shadow Root. When an existing ShadowRoot is supplied as the mount, that root is used directly.

```js
const instance = window.DerEditor.init({
  mount: '#dereditor',
  editable: false,
  oidNames: { '1.2.3.4': 'Example OID' },
  newWindowUrl: '/viewer/'
});
```

### 3.3 `autoInit()`

Searches for the default mount and initializes it with `fullscreen: true`. It returns the same default instance on subsequent calls. It returns `null` when there is no DOM or mount, or when a script has `data-dereditor-auto-init="false"`.

The Viewer script also calls `autoInit()` after the DOM is ready.

### 3.4 `ViewerInstance`

#### `loadBytes(input, notice?)`

Parses input with the Core `parseInput()` method and displays the tree. `input` can be any binary or string input supported by Core. `notice` is an optional message displayed after loading. A parsing failure is thrown to the caller.

#### `getNodeBytes(nodeId)`

Returns a `Uint8Array` containing the encoded node and subtree for the specified ID in the current document. It throws when the ID is not found.

#### `setEditable(editable)`

Converts the argument to a boolean and changes the editing mode. Switching to `false` closes open editing dialogs.

#### `close()`

Discards the current document, node state, and selection, and restores the Viewer's initial empty state.

#### `mount`

The mount Element or ShadowRoot resolved during initialization.

#### `root`

The ShadowRoot or Element into which the Viewer UI was rendered. With `shadowRoot: true`, this normally differs from `mount`.

## 4. OID Resolver API

### 4.1 Exports

```js
const oidResolver = require('@pkistudio/dereditor/oid-resolver');
```

| Property | Description |
| --- | --- |
| `names` | Frozen name map keyed by dotted OIDs |
| `resolve(oid)` | Returns a name, or an empty string when unresolved |
| `create(extraNames?)` | Returns a new resolver with added or overridden names |

```js
const customResolver = oidResolver.create({
  '1.2.840.113549': 'Custom RSA name',
  '1.2.3.4': 'Private example'
});

customResolver.resolve('1.2.3.4'); // Private example
```

Custom names passed to `create()` override default names. The returned frozen resolver also has `names`, `resolve()`, and `create()` members. Its `create()` method derives another resolver using the current name set as its base. A names argument that is an array or is not an object causes an exception.

In CommonJS, `oids.json` is loaded automatically. In the browser, the OID Resolver uses `window.DerEditorOidNames` as its default names if that global exists when the script loads. Separately, the Viewer can retrieve a name map from `oidUrl`.

## 5. Compatibility and errors

- Package exports remain CommonJS compatible.
- Importing the Viewer is safe without a DOM, but `init()` requires a browser DOM.
- APIs that fail to parse, convert, or locate data throw an `Error`. Error messages are intended for diagnosis; no stable machine-readable error codes are currently provided.
- Core node fields are also used by the Viewer for editing. For persistent storage or integration with external systems, prefer the result of `serializeNode()` or `serializeTree()`.
- The public compatibility surface consists of the exports, options, and return values documented here. Internal implementation details and DOM structure are not public API.

For integration examples, see the [developer guide](../manuals/dereditor-developer-guide.md). For user-facing requirements and behavior, see the [feature specification](feature-specification.md).
