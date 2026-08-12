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

The supplied `pkistudio.ico` is not referenced by the application and was left untouched.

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
- `npm test` passed all 16 tests.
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

## Core and viewer duplication analysis

The current viewer still contains a substantial duplicate implementation of Core behavior.

- The Core module has 48 named functions.
- The viewer has 159 named functions.
- 36 function names are shared between the two modules.
- Shared areas include ASN.1 tag tables, byte helpers, Base64/PEM/HEX conversion, OID encoding and decoding, DER parsing, DER encoding, value descriptions, and node-byte extraction.
- The viewer exposes `core: root?.DerEditorCore || null`, but its parser and encoder do not call the Core API.
- Importing the viewer alone currently produces `viewer.core === null`; the existing test load order masks this because it imports the Core module first.

This duplication has not yet been refactored. The recommended direction is:

1. Make `dereditor-core.js` the single source of truth for DER parsing and encoding.
2. Inject or import the Core API into `dereditor.js`.
3. Replace viewer-local parser, encoder, PEM, HEX, OID, and shared value helpers with Core calls.
4. Move reusable edit validation and ASN.1 value codecs into the Core module.
5. Keep DOM rendering, dialogs, browser file handling, and display-only formatting in the viewer.
6. Add an isolated viewer-import test that does not preload the Core module.

## Current publication state

No commit, push, pull request, GitHub Pages deployment, Wiki update, npm publication, or social announcement was performed during this work. All implementation changes remain in the local working tree for review.

## Suggested next steps

1. Refactor the viewer to consume the Core API and remove duplicate DER logic.
2. Expand tests so the same DER fixtures exercise both the Core API and UI adapter.
3. Review the local diff and decide whether to commit and push the initial standalone implementation.
4. Plan Wiki, npm, Pages, and release-announcement integration as separate follow-up work.
