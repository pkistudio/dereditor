# DerEditor initial development journal

Date: 2026-08-12

## Background

The goal is to develop `pkistudio/dereditor` as a foundational module in the PkiStudio product family, based on the functionality of `pkistudio/pkistudiojs` while making the new repository fully self-contained.

The initial scope intentionally excludes Wiki migration, Bluesky announcements, npm publication, WordPress publication, and shared managed-rules integration. These integrations will be considered separately after the standalone application structure is established.

## Initial repository state

- The local Git remote already pointed to `https://github.com/pkistudio/dereditor`.
- The repository contained only `README.md` and `LICENSE` in the initial commit.
- `dereditor.ico` and `pkistudio.ico` were present as untracked source assets.
- The source repository was inspected separately without altering its history or remote.

## Source import and independence

The application, Core API, bundled OID resolver, OID data, tests, and local static server were brought into this repository.

The following external integration configuration was deliberately not imported:

- GitHub Wiki setup and Wiki development tasks
- Bluesky release announcements
- npm publishing workflows
- WordPress release publishing
- managed-rules synchronization
- GitHub Pages publication workflow

The package contains no `dependencies`, `devDependencies`, `peerDependencies`, or `optionalDependencies`. The parser, encoder, viewer, OID resolver, and OID data are all stored in this repository.

## Naming changes

The project was renamed throughout from the previous PkiStudioJS naming to DerEditor naming.

- Product name: `DerEditor`
- Repository: `pkistudio/dereditor`
- Package name reserved for future publication: `@pkistudio/dereditor`
- Core file: `app/static/dereditor-core.js`
- Viewer file: `app/static/dereditor.js`
- Browser globals: `window.DerEditor`, `window.DerEditorCore`, and `window.DerEditorOidResolver`
- DOM integration hooks: `#dereditor`, `data-dereditor`, and `data-dereditor-*`
- Default exported DER filename: `dereditor.der`

The initial standalone version was set to `0.1.0`. Version metadata is synchronized across the package manifest, Core API, viewer, and README.

An intermediate `DEREditor` product spelling was replaced with `DerEditor` in documentation, the HTML title, About dialog, errors, tests, and the license description. Lowercase `dereditor` remains the convention for filenames, package paths, repository names, and DOM attributes.

## Favicon

The supplied `dereditor.ico` is used as the application favicon.

- Deployed file: `app/static/dereditor.ico`
- HTML reference: `<link rel="icon" href="dereditor.ico" sizes="any" />`
- The deployed copy was verified to match the supplied icon by SHA-256.
- The local static server returns the icon with HTTP 200 and `image/x-icon` content type.

The supplied `pkistudio.ico` was initially left untouched because the standalone DerEditor application does not use it as its favicon. It was later added as the exported package asset `@pkistudio/dereditor/pkistudio.ico`, allowing consuming PkiStudio products to resolve or bundle the shared family icon without changing DerEditor's own favicon.

## License

The MIT license format was aligned with the source project's license style while using the DerEditor product description:

```text
DerEditor - a foundational ASN.1 DER viewer and editor for the PkiStudio product family

Copyright (c) 2000-2026 pkistudio
```

The standard MIT license terms remain unchanged.

## Documentation and development configuration

- `README.md` now documents the standalone architecture, local development, browser globals, module entry points, editing mode, and DER identifier editing.
- `AGENTS.md` defines the project architecture and naming conventions and prohibits dependencies on other PkiStudio repositories.
- VS Code launch and server tasks use the DerEditor naming.
- Wiki-specific VS Code tasks were removed.

## Verification performed

### Automated checks

- `npm ci` completed with zero downloaded application dependencies and zero reported vulnerabilities.
- `npm test` initially passed all 16 tests, passed all 18 tests after the Core/viewer refactoring, passed all 19 tests after the documentation contract was added, passed all 20 tests after the context-menu regression test was added, passed all 21 tests after the shared icon export was added, passed all 22 tests after the user-manual contract was added, and passed all 23 tests after the developer-guide contract was added.
- `npm run check` passed JavaScript syntax checks for the Core API, viewer, and server.
- `git diff --check` reported no whitespace errors.
- `npm pack --dry-run` confirmed that the future package would contain only the intended Core, viewer, icon, OID, README, license, and manifest files.

Tests cover parsing, serialization, PEM and HEX input, OID resolution, package exports, version synchronization, viewer import safety, editing contracts, new-window behavior, document actions, DerEditor naming, and the absence of package dependencies.

### Browser smoke test

A temporary headless Chrome environment was installed outside the repository so that browser testing would not add project dependencies.

The browser test verified:

- The page title is `DerEditor`.
- The favicon, Core script, and viewer script return HTTP 200.
- `window.DerEditor` and `window.DerEditorCore` are available.
- Legacy `window.PkiStudio` and `window.PkiStudioCore` globals are absent.
- DER `3003020101` renders as a SEQUENCE containing INTEGER `1`.
- The INTEGER value can be edited from `1` to `2` through the UI.
- The resulting DER is `3003020102`.
- The About dialog displays `DerEditor` and `Version 0.1.0`.
- Closing the document restores the empty state and disables document actions.
- No console errors, page exceptions, or failed browser requests occurred.

## Initial Core and viewer duplication analysis

The initial viewer contained a substantial duplicate implementation of Core behavior.

- The Core module has 48 named functions.
- The viewer has 159 named functions.
- 36 function names are shared between the two modules.
- Shared areas include ASN.1 tag tables, byte helpers, Base64/PEM/HEX conversion, OID encoding and decoding, DER parsing, DER encoding, value descriptions, and node-byte extraction.
- The viewer exposed `core: root?.DerEditorCore || null`, but its parser and encoder did not call the Core API.
- Importing the viewer alone produced `viewer.core === null`; the existing test load order masked this because it imported the Core module first.

The recommended direction identified during the analysis was:

1. Make `dereditor-core.js` the single source of truth for DER parsing and encoding.
2. Inject or import the Core API into `dereditor.js`.
3. Replace viewer-local parser, encoder, PEM, HEX, OID, and shared value helpers with Core calls.
4. Move reusable edit validation and ASN.1 value codecs into the Core module.
5. Keep DOM rendering, dialogs, browser file handling, and display-only formatting in the viewer.
6. Add an isolated viewer-import test that does not preload the Core module.

## Core and viewer integration refactoring

The first follow-up task implemented the Core integration described above.

- The CommonJS viewer now requires `./dereditor-core.js` itself, so importing `@pkistudio/dereditor/viewer` without preloading the Core module returns a non-null `viewer.core`.
- Browser script-tag use receives `window.DerEditorCore`; `init()` reports a clear error when the Core script was not loaded first.
- DER input loading and model rebuilding now use `core.parseInput()`.
- The viewer consumes Core byte, input, OID, parsing, encoding, tag-name, and value-description helpers.
- Duplicate viewer implementations of the ASN.1 tag tables, DER parser, DER encoder, PEM decoder, HEX decoder, OID codec, and value-description functions were removed.
- Viewer size decreased from 3,776 lines to 3,377 lines.
- Shared named functions decreased from 36 to 3. The remaining names are UI-specific wrappers or nested traversal helpers rather than duplicate DER implementations.
- An isolated child-process test now verifies that the viewer loads the same Core instance without relying on test module order.
- A source-contract test prevents the shared parser, encoder, PEM decoder, and value-description implementations from being reintroduced into the viewer.

After the refactoring, all 18 Node tests, syntax checks, whitespace checks, and the browser smoke test passed. The browser test again verified Core identity, DER loading, INTEGER editing from `1` to `2`, re-encoding as `3003020102`, About display, Close behavior, and the absence of browser errors.

## Functional and API specifications

The next task added a `docs` directory with two specifications derived from the current implementation. They were initially written in Japanese and subsequently translated into English.

- `docs/feature-specification.md` defines supported input formats, ASN.1 and BER behavior, tree display, OID resolution, editing and validation, copy/save operations, new-window transfer, embedding, themes, error handling, and current exclusions.
- `docs/api-specification.md` defines all exported Core, Viewer, and OID Resolver APIs, their options, return values, node structures, package entry points, browser globals, and error behavior.
- `README.md` links to both specifications.
- The documentation contract tests verify that both document versions match the package and that every current public export is named in the API specification.

## Node context submenu correction

Browser testing found that `pointerover` and `focusin` opened a node context submenu before its click handler ran. The click handler then interpreted the submenu as already open and closed its persistent state, leaving `aria-expanded="false"` even though CSS hover or focus could still make the submenu visible. This caused inconsistent or unusable behavior depending on the browser and input method.

Submenu visibility is now controlled exclusively by the trigger click and the `submenu-open` class. Clicking a trigger opens it with `aria-expanded="true"`, clicking it again closes it, and selecting another trigger closes the previous submenu. A source-contract test prevents hover or focus JavaScript handlers from reintroducing the conflicting state.

## English user manual

The `manuals/dereditor-user-manual.md` operating guide was created from the current DerEditor implementation and specifications, using the earlier repository Wiki only as a structural reference. It covers startup, loading, tree navigation, inspection, value and identifier editing, insertion, addition, deletion, copying, new-window actions, saving, read-only mode, themes, troubleshooting, and limitations.

All examples, labels, integration names, and product references use DerEditor. A documentation contract checks the manual version and prevents legacy product and integration names from being introduced.

## English developer guide

The `manuals/dereditor-developer-guide.md` integration guide was added to bridge the gap between the API reference and working application setup. It documents local package installation before npm publication, CommonJS and ES module interoperability, Core parsing and serialization, script-tag and module-based Viewer embedding, all Viewer options and instance methods, OID customization, shared icon resolution, new-window requirements, security considerations, integration tests, and compatibility boundaries.

The guide uses executable DerEditor package names and examples throughout. Its documentation contract checks version synchronization, every package export subpath, key integration topics, and the absence of legacy product and integration names. The `docs` and `manuals` directories were also added to the package file list so README links remain valid in an installed package.

## Current publication state

The standalone implementation and subsequent Core integration, documentation, shared-asset, and manual updates have been committed directly and pushed to `origin/main`. No pull request, GitHub Pages deployment, Wiki update, npm publication, or social announcement was performed.

## Suggested next steps

1. Move reusable edit validation and ASN.1 value codecs from the viewer into the Core API where doing so improves product-family reuse.
2. Expand browser fixtures for BER indefinite lengths, encapsulated BIT/OCTET STRING data, PEM, and OID editing.
3. Plan Wiki, npm, Pages, and release-announcement integration as separate follow-up work.
