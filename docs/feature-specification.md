# DerEditor Feature Specification

Version: 0.1.3
Last updated: 2026-08-12

## 1. Purpose

DerEditor is a browser-based viewer and editor for parsing, displaying, editing, and re-encoding ASN.1 DER, BER, and PEM data. It provides both a user interface and a reusable Core API as a foundational module of the PkiStudio product family.

## 2. Design principles

- File parsing and editing are performed entirely in the browser.
- `app/server.js` serves static files only. It does not receive or store loaded data.
- The Core module is the single implementation of DER parsing, encoding, input decoding, and shared ASN.1 value processing.
- The UI module uses the Core API and is responsible for DOM rendering and user interaction.
- The application requires no build tools, runtime packages, or other PkiStudio repositories.
- The user interface is currently provided in English.

## 3. Supported input

### 3.1 Input formats

| Format | Support |
| --- | --- |
| DER | ASN.1 binary data using definite lengths |
| BER | Binary data including constructed indefinite-length values and EndOfContent markers |
| PEM | `BEGIN` / `END` blocks; multiple blocks are concatenated after decoding |
| Headerless Base64 | Base64 text with whitespace removed; the decoded data must be valid ASN.1 |
| HEX | An even number of hexadecimal digits, with optional whitespace |

When automatically detecting a text input format, DerEditor tries PEM, headerless Base64, and HEX in that order. Binary input is treated as DER/BER if it cannot be interpreted as PEM or headerless Base64.

### 3.2 Input methods

- File selection from the Load menu
- Dragging and dropping a file onto the viewer
- Loading PEM from the clipboard in a secure context
- Loading HEX from the clipboard in a secure context
- The Viewer Instance API's `loadBytes()` method
- `localStorage` data transferred to a new viewer window

The file selection UI primarily accepts the following extensions and MIME types:

```text
.der, .pem, .cer, .crt, .csr, .p7b, .p7c, .crl, .bin
application/pkix-cert
application/pkcs10
application/octet-stream
text/plain
```

The filename extension does not determine how the input is interpreted. The actual format is detected from its contents.

## 4. ASN.1 parsing

### 4.1 Identifiers

- Parses all four classes: Universal, Application, Context-specific, and Private.
- Parses primitive and constructed encodings.
- Parses short-form tag numbers and the high-tag-number form.
- Restricts high-tag-number values to a safely representable range.

### 4.2 Lengths

- Parses short-form lengths.
- Parses long-form lengths.
- Parses indefinite lengths for constructed values.
- Rejects indefinite lengths for primitive values.
- Parses the children of an indefinite-length value through its matching EndOfContent marker.

### 4.3 Nested data

- Parses constructed values recursively.
- Recognizes a BIT STRING as encapsulated data when its unused-bits byte is `0` and the remaining bytes can be parsed as ASN.1.
- Recognizes an OCTET STRING as encapsulated data when its complete value can be parsed as ASN.1.
- Treats a value as an ordinary primitive value if it cannot be parsed as encapsulated data.

### 4.4 Round-trip validation

By default, the Core `parseInput()` method verifies that re-encoding the parse result produces the original byte sequence. A mismatch is an error. API callers can disable this validation with `validateRoundTrip: false`.

## 5. Tree display

The viewer displays the following information for each parsed node:

- Universal tag name, or class and tag number
- Value length or `Indefinite`
- Decoded value, when available
- HEX value preview
- OID name
- Header length
- Start and end offsets of the value
- Icons that distinguish primitive, constructed, and encapsulated nodes

The following Universal tags have defined display names:

| Tag | Name |
| ---: | --- |
| 1 | BOOLEAN |
| 2 | INTEGER |
| 3 | BIT STRING |
| 4 | OCTET STRING |
| 5 | NULL |
| 6 | OBJECT IDENTIFIER |
| 10 | ENUMERATED |
| 12 | UTF8String |
| 16 | SEQUENCE |
| 17 | SET |
| 18 | NumericString |
| 19 | PrintableString |
| 20 | TeletexString |
| 22 | IA5String |
| 23 | UTCTime |
| 24 | GeneralizedTime |
| 30 | BMPString |

An undefined Universal tag is displayed as `Universal <tag number>`.

The Tools menu can expand or collapse every node. A constructed indefinite-length value includes a display-only EndOfContent node.

## 6. OID resolution

- By default, the viewer loads `oids.json` asynchronously and displays names for OBJECT IDENTIFIER values.
- The `oidUrl` option changes the OID data URL.
- The `oidResolver` or `oidNames` option supplies custom resolution behavior.
- A custom name overrides a bundled name for the same OID.
- ASN.1 parsing and editing remain available if loading the OID data fails.

## 7. Editing

### 7.1 Editing mode

- The viewer is editable by default.
- The `editable: false` option initializes it as read-only.
- `setEditable(false)` and `setEditable(true)` change the mode at runtime.
- Read-only mode disables editing, insertion, addition, deletion, and DER saving.
- Display, expand/collapse, copy, Close, and About remain available in read-only mode.
- Switching to read-only mode closes any open editing dialogs.

### 7.2 Identifier editing

The following identifier properties of an existing node can be edited:

- ASN.1 class
- Tag number
- Definite or indefinite length for a constructed value

Editing does not change whether an existing node is primitive or constructed. When changing a node to a Universal tag, the current content is validated against the constraints of the target tag.

### 7.3 Primitive value editing

| Type | Editing method |
| --- | --- |
| OBJECT IDENTIFIER | Dotted-decimal string |
| UTF8String | Text |
| NumericString | Text containing digits and spaces |
| PrintableString | Text using the PrintableString character set |
| TeletexString | ASCII text |
| IA5String | ASCII text |
| UTCTime | Date, time, and GMT or offset |
| GeneralizedTime | Date, time, and GMT or offset |
| BMPString | Text encoded as 2-byte character units |
| BIT STRING | Unused-bits count and HEX data |
| OCTET STRING | HEX data |
| Other primitive values | Raw HEX data |

The BIT STRING unused-bits count must be from 0 through 7, and must be 0 when the data is empty. The HEX editors for BIT STRING, OCTET STRING, and other binary values can load the contents of a local file as the value.

UTCTime supports years from 1950 through 2049 and is encoded as `YYMMDDHHMMSSZ` or an offset form. GeneralizedTime is encoded as `YYYYMMDDHHMMSSZ` or an offset form.

### 7.4 Node structure editing

The action menu opened from a node icon supports the following operations:

- Insert a new node before the selected node.
- Add a child to a selected constructed node.
- Insert or add one ASN.1 element from clipboard or manually entered HEX.
- Delete a node.

A new node can specify its class, tag number, primitive or constructed encoding, content, and indefinite-length setting. Clipboard HEX must contain exactly one ASN.1 element that can be re-encoded.

After an edit, the entire document is re-encoded and parsed again. Node IDs are therefore reassigned after each editing operation and must not be treated as persistent identifiers.

## 8. Copying and saving

### 8.1 Clipboard output

The following representations can be copied for a selected node:

- The complete node DER as lowercase HEX text
- A tree representation containing tags, lengths, values, child nodes, and a HEX dump

The viewer uses the Clipboard API for writing when it is available in a secure context, and otherwise falls back to the legacy copy command. Reading from the clipboard requires a secure context and the Clipboard API.

### 8.2 DER saving

- Saves the current document as DER/BER bytes.
- Uses `dereditor.der` as the default filename.
- Uses the File System Access API to select the destination when it is available in a secure context.
- Otherwise confirms the filename and saves through a browser download.
- Saving is unavailable when no document is loaded or the viewer is read-only.

## 9. Opening a new window

The following operations are available for a selected node:

- Display the node's subtree in a new window.
- Extract and display the inner ASN.1 of an encapsulated BIT STRING or OCTET STRING in a new window.

The transfer data is stored as Base64 under a temporary key in same-origin `localStorage`. The new window deletes the key after loading it. The current light or dark theme is also passed in the URL query.

When `newWindowUrl` is specified, that URL is used for the new viewer. Otherwise, the current URL is used. If the popup is blocked, the transfer data is deleted and an error is displayed.

## 10. Embedding and initialization

### 10.1 Automatic initialization

The Viewer script initializes automatically after the DOM is ready when an element matches one of the following selectors:

```text
[data-dereditor-mount]
[data-dereditor]
#dereditor
```

Automatic initialization is disabled when a script element has `data-dereditor-auto-init="false"`. The `autoInit()` method creates at most one default instance per page.

### 10.2 Shadow DOM

- By default, the viewer creates an open Shadow Root on the mount element.
- The `shadowRoot: false` option renders directly into the mount element.
- A Shadow Root can itself be supplied as the mount.

### 10.3 Fullscreen mode

When `fullscreen: true`, the mount and page are expanded to fill the browser viewport. Automatic initialization enables fullscreen mode.

### 10.4 Theme

- The viewer selects light or dark mode from the operating system's `prefers-color-scheme` setting.
- The URL query `theme=light` or `theme=dark` overrides that setting.
- The selected theme is reflected in the mount's `data-dereditor-theme` attribute.

## 11. Error handling

- Invalid tags, invalid lengths, boundary overruns, and unexpected EndOfContent markers are parsing errors.
- File parsing errors are displayed in the viewer area.
- Value validation errors are displayed in the corresponding editing dialog.
- Failure to load OID data produces a console warning and does not stop document operations.
- Popup, clipboard, `localStorage`, and saving failures are displayed in the notice area at the bottom of the viewer.
- Calling Viewer `init()` without a DOM produces an explicit error. Importing the CommonJS module alone does not require a DOM.

## 12. Out of scope

The following are outside the scope of the current version:

- Type validation against an ASN.1 schema
- Protocol-level semantic validation of X.509 certificates, CSRs, CRLs, CMS, or similar structures
- Digital signature verification or re-signing
- Server-side transmission or storage of loaded files
- Multi-user collaborative editing
- Automatic publication operations, Wiki updates, or social-media notifications; the separate npm workflow requires explicit confirmation and is an operational concern rather than Viewer functionality
