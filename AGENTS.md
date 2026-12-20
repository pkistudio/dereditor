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
- `.github/workflows/release.yml`: confirmed manual recovery through the Pages workflow.
- `.github/workflows/pages.yml`: PR distribution previews, verified default-branch Pages deployment and automatic GitHub Releases on version increases.
- `.github/workflows/npm-publish.yml` orchestrates delivery through Pages, GitHub Release and npm, with confirmed npm-only recovery.
- `.github/workflows/ci.yml`: pull-request and default-branch validation workflow.
- `scripts/prepare-release.js`: semantic version resolution and metadata synchronization.
- `scripts/release-impact.js`: deterministic module-change classification for merge-time release decisions.
- `docs/development-process.md`: issue, branch, pull-request, merge, and release procedure.
- `docs/github-prerequisites.md`: required GitHub, Codespaces, environment, and npm Trusted Publishing settings.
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

## Development workflow

- Every repository modification must be tracked by a GitHub Issue. Reuse a suitable open Issue when one exists; otherwise create one before editing files. Read-only investigation and explanation do not require an Issue.
- Create a dedicated branch from the current default branch for each Issue. Use a descriptive `agent/issue-<number>-<slug>` name and never implement changes directly on `main`.
- Implement the requested change and run `npm test` and `npm run check` on the Issue branch. Add focused regression tests when behavior or repository automation changes.
- After successful validation, commit only the intended files, push the Issue branch, and open a Draft pull request linked with `Closes #<number>`. The original change request authorizes Issue creation, branch creation, commit, push, and Draft PR creation without additional approval prompts.
- Creating or updating a pull request does not authorize merging or releasing it. Leave the pull request open until the requester explicitly asks to merge.
- When the requester explicitly asks to merge a pull request, first classify its changed paths with `scripts/release-impact.js` before changing any version metadata.
- If the pull request has no module-impacting changes, validate, mark the PR ready, and merge it without changing the version or creating a GitHub or npm release. Documentation-only, manual-only, test-only, journal-only, CI/workflow-only, process-only, and development-tooling-only changes are merge-only.
- If the pull request has module-impacting changes, the merge request authorizes the complete merge-and-release sequence without further approval prompts: select and apply a new version on the Issue branch, validate and push it, mark the PR ready, merge it, create the matching GitHub Release, and publish the same version to npm.
- Before creating a GitHub Release for a module-impacting change, require the exact merged `main` commit to have a successful `github-pages` deployment. The Pages workflow must validate and publish `app/static/`, then verify the public files before the release workflow can proceed.
- For a module-impacting change, use an exact requested version or increment when supplied. If the merge request does not specify either, use the next patch version after the latest stable GitHub Release.
- Stop the merge-and-release sequence if required tests, PR checks, merge, GitHub Release, or npm publication fail. Diagnose and fix failures on the Issue branch when possible; do not claim completion for a partial release.

## Release policy

- Never infer merge or release authorization from a request to implement, commit, push, or create a pull request.
- An explicit request to merge authorizes merging without an additional approval prompt. It authorizes versioning, GitHub Release creation, and npm publication only when `scripts/release-impact.js` reports module-impacting changes. A merge-only change must keep the current version and must not create either release.
- For an authorized release, prepare the version on the Issue branch. Merging an increase into `main` runs `.github/workflows/npm-publish.yml`. Verify the exact Pages deployment, release tag and downloads, then verify npm integrity and `latest` in the same run.
- Use `.github/workflows/release.yml` with confirmation `RELEASE` only for authorized recovery. It reruns the full Pages and Release workflow. A missing or unsuccessful Pages deployment blocks the release.

- Accept an exact `X.Y.Z` version when requested. Without an exact version, use `0.1.0` for the first release or apply the requested `patch`, `minor`, or `major` increment to the latest stable GitHub Release.
- Keep the Git tag and GitHub Release title to the bare version number, without a `v` prefix or product-name suffix.
- Outside the merge-and-release sequence, never infer npm publication authorization from GitHub Release authorization. Publish to npm only when the requester explicitly includes npm publication or separately confirms it.
- Publish `@pkistudio/dereditor` under the npm user scope `pkistudio`; no npm organization is used.
- Use manual dispatch of `.github/workflows/npm-publish.yml` only for authorized npm recovery. Require the exact `NPM_RELEASE` confirmation.
- The npm job must publish only the tested package for an existing stable GitHub Release. It must not calculate versions, change files, commit, or create tags.
- Use npm Trusted Publishing through the GitHub `npm` environment restricted to branch `main`. No npm publishing token is needed.
