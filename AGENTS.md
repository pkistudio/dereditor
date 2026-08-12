# Project Guidelines

## Project overview

DerEditor is a standalone browser-based ASN.1 DER/BER/PEM viewer and editor with a reusable CommonJS Core API. It is a foundational module in the PkiStudio product family.

Key files:

- `app/static/dereditor-core.js`: parser, serializer, encoder, OID helpers, and package entry point.
- `app/static/dereditor.js`: browser viewer UI, script-tag API, and viewer export.
- `app/static/oid-resolver.js`: bundled OID resolver API.
- `app/static/oids.json`: bundled OID names.
- `app/server.js`: local static server; application data must remain client-side.
- `pkistudio.ico`: package-exported shared PkiStudio product-family icon.
- `docs/feature-specification.md`: user-visible functional behavior.
- `docs/api-specification.md`: public Core, Viewer, and OID Resolver contracts.
- `manuals/dereditor-user-manual.md`: end-user operating instructions.
- `manuals/dereditor-developer-guide.md`: package consumption and application-integration instructions.
- `test/dereditor-api.test.js`: public API and documentation-contract tests.

## Development commands

Run before handing off code changes:

```sh
npm test
npm run check
```

Run `node app/server.js` when browser verification is needed.

## Architecture

- Keep the project build-free unless a task explicitly requires a build system.
- Do not add dependencies on other PkiStudio repositories.
- Preserve CommonJS compatibility for package exports.
- `@pkistudio/dereditor` and `@pkistudio/dereditor/core` resolve to `app/static/dereditor-core.js`.
- `@pkistudio/dereditor/pkistudio.ico` resolves to the packaged root `pkistudio.ico` asset.
- The viewer export must be import-safe without a DOM; `init()` still requires a browser DOM.
- Keep DER parsing, encoding, input decoding, and shared ASN.1 value helpers in `dereditor-core.js`; the viewer must consume the Core API instead of duplicating them.
- Script-tag usage exposes `window.DerEditor`, `window.DerEditorCore`, and `window.DerEditorOidResolver`.
- Keep viewer behavior stable for `init`, `loadBytes`, `getNodeBytes`, `setEditable`, `close`, `root`, `oidUrl`, `newWindowUrl`, `fullscreen`, and `editable`.

## Conventions

- Use plain JavaScript and avoid adding a bundler, transpiler, or framework without a specific need.
- Keep version metadata synchronized in `package.json`, `app/static/dereditor-core.js`, `app/static/dereditor.js`, `README.md`, and the files under `docs/` and `manuals/`.
- Use `dereditor` for filenames and DOM attributes, and `DerEditor` for the product and JavaScript globals.
- Keep Wiki, npm publishing, and social-release automation out of the repository until explicitly requested.
