# DerEditor User Manual

Version: 0.1.3
Last updated: 2026-08-12

## 1. Introduction

DerEditor is a browser-based ASN.1 DER, BER, and PEM viewer and editor. It displays encoded data as a navigable tree and provides tools for inspecting, editing, inserting, deleting, copying, and saving ASN.1 elements.

Parsing and editing take place locally in the browser. The included Node.js server serves only static application files and does not receive or store the documents you open.

## 2. Starting DerEditor

To use the public application, open:

```text
https://pkistudio.github.io/dereditor/
```

The public site downloads the static application into the browser. ASN.1 documents remain local to the browser and are not uploaded to a DerEditor server.

To run the same application locally, use the repository directory:

```sh
node app/server.js
```

Then open:

```text
http://localhost:8080/
```

For clipboard input, use HTTPS or localhost and grant clipboard permission when the browser requests it. Clipboard output has a compatibility fallback, but clipboard input requires the browser Clipboard API in a secure context.

## 3. Quick start

To try DerEditor without preparing a file:

1. Copy this HEX value:

   ```text
   30060201010401FF
   ```

2. Open `Load` and select `from Clipboard as HEX`.
3. Confirm that the tree contains a `SEQUENCE`, an `INTEGER` with value `1`, and an `OCTET STRING`.
4. Click the icon beside `INTEGER` to open its node menu.
5. Select `Edit`, then select `Edit...` under Content.
6. Replace the value bytes with `02` and select `Apply`.
7. Open `Save` and select `to File as DER` to save the updated document.

If clipboard reading is unavailable, save the HEX bytes as a binary file with another tool and load the file, or use the manual HEX entry offered by clipboard-based insert operations.

## 4. Workspace overview

The application has a top menu, a tree viewer, and a notice area.

| Control | Purpose |
| --- | --- |
| `Load` | Open a file or read PEM/HEX text from the clipboard |
| `Save` | Save the current encoded document; disabled until a document is loaded and unavailable in read-only mode |
| `Close` | Clear the current document and return to the empty state |
| `Tools` | Expand or collapse all nodes |
| `About` | Display the DerEditor name and version |
| Notice area | Report completed actions, cancellations, and recoverable errors |

The viewer accepts files dropped anywhere on the tree area.

## 5. Loading data

### 5.1 Load from a file

Select `Load` > `from File`, or drag a file onto the viewer.

The file picker recognizes these common extensions:

```text
.der, .pem, .cer, .crt, .csr, .p7b, .p7c, .crl, .bin
```

The extension is only a file-selection hint. DerEditor detects the representation from the file contents.

### 5.2 Load PEM or headerless Base64

1. Copy a complete PEM block or headerless Base64-encoded ASN.1 value.
2. Select `Load` > `from Clipboard as PEM`.

A PEM input may contain one or more matching `BEGIN` / `END` blocks. Multiple decoded blocks are concatenated before ASN.1 parsing.

### 5.3 Load HEX

1. Copy an even number of hexadecimal digits representing encoded ASN.1 data.
2. Select `Load` > `from Clipboard as HEX`.

Uppercase and lowercase digits are accepted, and whitespace is ignored.

### 5.4 Supported representations

DerEditor supports:

- DER binary data using definite lengths.
- BER constructed values using indefinite lengths and EndOfContent markers.
- PEM blocks.
- Headerless Base64-encoded ASN.1 data.
- HEX text containing encoded ASN.1 bytes.

For automatically detected text input, DerEditor tries PEM, headerless Base64, and HEX in that order. Invalid identifiers, lengths, boundaries, or EndOfContent markers cause a parsing error.

## 6. Reading the ASN.1 tree

Each tree row represents one ASN.1 element. Depending on the element, the row can show:

- Tag name or class and tag number.
- Value length, or `Indefinite`.
- A decoded value.
- A compact HEX preview.
- A resolved OID name.
- An icon for a primitive, constructed, or encapsulated value.

Select the plus/minus control at the left of a structured node to expand or collapse its children. Select `Tools` > `Expand All` or `Collapse All` to apply the same action to the complete tree.

Expanded node details include the tag number, header length, value byte range, and decoded value. Constructed BER values with indefinite length include a display-only `EndOfContent (0)` child. That child is controlled by its parent and cannot be edited or deleted directly.

BIT STRING and OCTET STRING values can contain another complete ASN.1 structure. When DerEditor recognizes such content, it marks the node as encapsulated and makes the extracted structure available through the node menu.

## 7. Opening the node menu

Click the icon beside a tree node to open its menu. Click submenu triggers such as `Insert before`, `Add`, and `Send to` to open them. Clicking the same trigger again closes that submenu, and opening another submenu closes the previous one.

The node menu contains:

1. `Edit`
2. `Insert before`
3. `Add` for constructed nodes
4. `Delete`
5. `Send to`

Click outside the menu or press `Escape` to close it.

## 8. Inspecting and editing a node

### 8.1 DER inspector

Select a node icon, then select `Edit`. The DER inspector displays:

- Identifier class: Universal, Application, Context-specific, or Private.
- Encoding method: Structured or Primitive.
- Tag index.
- Definite or indefinite length state.
- Current length.
- Resolved tag name.
- A value description and HEX content preview.

For an existing node, you can change its class and tag index. You cannot change an existing node between Primitive and Structured. When selecting a Universal identifier, DerEditor validates the current content against the target Universal tag before accepting the change.

For a structured node, use `Indefinite` to switch between definite and indefinite length encoding. EndOfContent is added or removed automatically.

Select `OK` to apply identifier or length changes, or `Cancel` to discard them.

### 8.2 Editing primitive content

In the DER inspector, select `Edit...` under Content. The editor shown depends on the tag.

| Value type | Editor |
| --- | --- |
| OBJECT IDENTIFIER | Dotted-decimal text such as `1.2.840.113549` |
| UTF8String | Text |
| NumericString | Digits and spaces |
| PrintableString | PrintableString character set |
| TeletexString | ASCII text |
| IA5String | ASCII text |
| UTCTime | Date, time, and GMT or numeric offset |
| GeneralizedTime | Date, time, and GMT or numeric offset |
| BMPString | Text encoded as 2-byte character units |
| OCTET STRING | HEX bytes |
| BIT STRING | Unused-bits count and HEX bytes |
| Other primitive values | Raw HEX value bytes |

Constructed content is edited through child-node operations rather than as one raw value.

### 8.3 Time values

The time editor provides date, time, and zone controls.

- UTCTime accepts years from 1950 through 2049.
- UTCTime is encoded as `YYMMDDHHMMSSZ` or with a numeric offset.
- GeneralizedTime is encoded as `YYYYMMDDHHMMSSZ` or with a numeric offset.
- Choose `GMT` for `Z`, or `Local` and supply the offset sign, hours, and minutes.

Invalid calendar values or offsets remain in the dialog and produce a validation message.

### 8.4 BIT STRING, OCTET STRING, and raw HEX

Enter an even number of HEX digits. Whitespace is allowed. Use `Load from...` to replace the value with bytes from a local file.

For a BIT STRING, `Unused bits` must be an integer from 0 through 7. It must be 0 when the data is empty.

Select `Apply` to update the value or `Cancel` to discard it.

### 8.5 Validation and node IDs

After an edit, DerEditor re-encodes and re-parses the complete document. This validates the updated structure and refreshes lengths and offsets. Node IDs are reassigned during this process and are not persistent identifiers.

## 9. Inserting and adding nodes

### 9.1 Insert before

Use `Insert before` to create a sibling immediately before the selected node.

- `New Item` opens the new-element dialog.
- `from Clipboard as HEX Text` inserts one encoded ASN.1 element from HEX text.

### 9.2 Add

`Add` is available only for a constructed node. It creates a new last child under that node.

- `New Item` opens the new-element dialog.
- `from Clipboard as HEX Text` adds one encoded ASN.1 element from HEX text.

### 9.3 New-element dialog

The dialog starts with an empty primitive OCTET STRING. Before applying it, you can set:

- Class.
- Primitive or Structured method.
- Tag index.
- Raw HEX content for a primitive value.
- Definite or indefinite length for a structured value.

A newly created structured value starts without children. Add its children after creating it.

### 9.4 Insert or add from HEX

Clipboard HEX must contain exactly one complete ASN.1 element, not only its value bytes. DerEditor parses and re-encodes the element before inserting it.

If clipboard access is unavailable or denied, a manual HEX dialog opens. Paste or type the element there and select `Insert` or `Add`.

## 10. Deleting a node

Select the node icon and choose `Delete`. The selected node and all of its children are removed immediately, and the remaining document is re-encoded.

There is no undo command. Save a copy before deleting data that may be needed later.

## 11. Copying and opening selected data

Open `Send to` from the node menu.

| Action | Result |
| --- | --- |
| `New Window` | Opens the selected node and its complete subtree in another DerEditor window |
| `New Window as Extracted` | Opens inner ASN.1 from a recognized encapsulated BIT STRING or OCTET STRING; shown only when available |
| `Clipboard as Tree Text` | Copies an indented description with tags, lengths, values, children, and HEX data |
| `Clipboard as HEX Text` | Copies the complete encoded node and subtree as lowercase HEX |

New-window operations require popups and same-origin `localStorage`. If the browser blocks the popup, DerEditor removes the temporary transfer data and reports the failure in the notice area.

## 12. Saving and closing

### 12.1 Save the document

Select `Save` > `to File as DER`.

- The default filename is `dereditor.der`.
- In a secure context with File System Access support, the browser displays a native save picker.
- Otherwise, DerEditor asks for a filename and starts a browser download.
- The current encoded bytes are saved. Constructed values explicitly set to indefinite length remain BER indefinite-length values.

Save is disabled when no document is loaded or when the viewer is read-only.

### 12.2 Close the document

Select `Close` to clear the current bytes, tree, node selection, and editing dialogs. This does not close the browser tab.

## 13. Read-only mode

An embedded DerEditor instance can be initialized as read-only. In this mode:

- Editing, insertion, addition, deletion, and saving are disabled.
- Tree navigation, expand/collapse, copying, opening a new window, Close, and About remain available.
- Switching an active viewer to read-only closes any editing dialogs.

The standalone page starts in editable mode.

## 14. Theme and layout

DerEditor follows the browser or operating system light/dark preference. A host page or a new-window action can explicitly request the `light` or `dark` theme.

Large trees scroll within the viewer. On narrow screens, editing dialog fields are rearranged into a single-column layout.

## 15. Troubleshooting

### Clipboard input is unavailable

- Open DerEditor through HTTPS or `http://localhost`.
- Grant clipboard permission in the browser.
- Confirm that the clipboard contains text rather than a copied file object.
- For node insertion, use the manual HEX dialog that appears after a clipboard-read failure.

### The document cannot be parsed

- Confirm that HEX contains an even number of valid digits.
- Confirm that Base64 padding and PEM `BEGIN` / `END` labels are correct.
- Confirm that ASN.1 lengths do not exceed the available bytes.
- For BER indefinite lengths, confirm that every constructed value has a matching EndOfContent marker.

### A value cannot be applied

- Read the validation message in the current dialog.
- Verify the target Universal tag's content rules.
- For a BIT STRING, verify the unused-bits value.
- For time types, verify the year, calendar date, time, and offset.

### A new window does not open

- Allow popups for the DerEditor origin.
- Ensure that browser storage is enabled.
- If DerEditor is embedded, ensure its configured new-window URL serves a compatible DerEditor viewer.

### OID names are missing

OID name loading is optional. Failure to load the OID dictionary does not prevent parsing or editing. Reload the page and check that `oids.json` is reachable from the viewer URL.

## 16. Current limitations

DerEditor does not currently provide:

- Validation against an ASN.1 schema.
- Protocol-level semantic validation for certificates, CSRs, CRLs, CMS, or similar formats.
- Digital signature verification or re-signing.
- Undo/redo history.
- Multi-user collaborative editing.
- Server-side storage of opened documents.

For technical behavior and integration details, see the [developer guide](dereditor-developer-guide.md), [feature specification](../docs/feature-specification.md), and [API specification](../docs/api-specification.md).
