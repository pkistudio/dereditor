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
- `.github/workflows/release.yml`: confirmed, manually dispatched GitHub Release workflow.
- `.github/workflows/npm-publish.yml`: separately confirmed npm publication workflow.
- `scripts/prepare-release.js`: semantic version resolution and metadata synchronization.
- `docs/release-process.md`: release authorization, versioning, and display rules.
- `docs/npm-publishing.md`: npm user scope, authentication, and publication procedure.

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
- Keep Wiki and social-release automation out of the repository until explicitly requested.

## Release policy

- Never create a release automatically or infer release authorization from a request to implement, commit, or push changes.
- Before releasing, obtain explicit confirmation from the requester. A request that explicitly asks to complete the release in the same operation counts as that confirmation.
- Use the manually dispatched `.github/workflows/release.yml` workflow for GitHub Releases and supply its required `RELEASE` confirmation.
- Accept an exact `X.Y.Z` version when requested. Without an exact version, use `0.1.0` for the first release or apply the requested `patch`, `minor`, or `major` increment to the latest stable GitHub Release.
- Keep the Git tag and GitHub Release title to the bare version number, without a `v` prefix or product-name suffix.
- Never infer npm publication authorization from GitHub Release authorization. Publish to npm only when the requester explicitly includes npm publication or separately confirms it.
- Publish `@pkistudio/dereditor` under the npm user scope `pkistudio`; no npm organization is used.
- Use the separately dispatched `.github/workflows/npm-publish.yml` workflow and require its exact `NPM_RELEASE` confirmation.
- Derive npm versions only from an existing stable GitHub Release. The npm workflow must not calculate versions, change files, commit, or create tags.
- Prefer npm Trusted Publishing through the GitHub `npm` environment. Permit `token-bootstrap` only for the first publication, then remove and revoke `NPM_TOKEN`.
