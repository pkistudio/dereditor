# DerEditor Development Process

Version: 0.1.4

## Scope

This process applies to every modification of source code, tests, documentation, package metadata, repository configuration, and GitHub Actions workflows. Read-only investigation, review, and explanation do not require a tracking Issue or branch.

## Issue-first development

Before changing files, create a GitHub Issue or identify an existing open Issue that covers the requested work. The Issue must describe the objective, expected behavior, and relevant validation. A user request to make a change authorizes creating the Issue without a separate confirmation prompt.

Create a dedicated branch from the current `main` branch using this pattern:

```text
agent/issue-<number>-<short-description>
```

Do not implement requested changes directly on `main`.

## Implementation and pull request

Implement the change on the Issue branch and add focused regression coverage when behavior or automation changes. Before handing off the branch, run:

```sh
npm test
npm run check
git diff --check
```

After validation succeeds:

1. commit only files within the Issue scope;
2. push the dedicated branch;
3. open a Draft pull request against `main`;
4. include `Closes #<number>` in the PR description; and
5. report the Issue, branch, commit, checks, and PR.

The original change request authorizes all of these steps. Do not interrupt the workflow to request separate approval for Issue creation, branch creation, commit, push, or Draft PR creation.

PR creation does not authorize merge or release. Leave the PR open until the requester explicitly asks to merge it.

## Release impact classification

Before applying a version during an explicit merge request, list every path changed by the pull request relative to `main` and pass the list to the classifier:

```sh
gh pr diff <number> --name-only | node scripts/release-impact.js
```

The classifier is the source of truth for the merge decision. These paths are module-impacting and require a new version and release:

- `app/**`, including the Core, Viewer, server, bundled OID data, and application icons;
- `package.json` and `package-lock.json`, which define the package identity, exports, dependencies, and installation metadata;
- `pkistudio.ico`, which is a public package export;
- `LICENSE`, which changes the terms distributed with the module; and
- `.npmignore`, if introduced, because it changes the published package contents.

Changes limited to `docs/**`, `manuals/**`, `journals/**`, `test/**`, `.github/**`, `scripts/**`, `AGENTS.md`, `README.md`, or `.gitignore` are merge-only and must not alter the version, create a GitHub Release, or publish to npm. An unrecognized path defaults to module-impacting so a new runtime or package file cannot accidentally bypass a release. Update the classifier deliberately when introducing a new known merge-only category.

## Explicit merge request

An explicit instruction to merge a pull request authorizes the applicable sequence below without an additional approval prompt.

For every pull request:

1. ensure the Issue branch is current enough to merge safely;
2. classify the complete changed-path list before editing version metadata; and
3. run the local test and check commands and wait for required PR checks.

When `releaseRequired` is `false`, mark the Draft PR ready, merge it into `main`, verify the merge, default-branch CI, and GitHub Pages deployment, and stop. Keep the existing package version and do not dispatch either release workflow.

When `releaseRequired` is `true`:

1. resolve the release version from the latest stable GitHub Release;
2. use an exact requested version or requested `patch`, `minor`, or `major` increment, defaulting to `patch` when neither is specified;
3. apply the version to the Issue branch with `node scripts/prepare-release.js apply <version>`;
4. rerun validation, commit and push the version changes, and wait for required PR checks;
5. mark the Draft PR ready and merge it into `main`;
6. wait for `npm-publish.yml` to call `pages.yml` to validate, deploy `app/static/`, and verify the public files for the exact merged commit;
7. verify `https://pkistudio.github.io/dereditor/` is reachable and perform a browser smoke test when public application behavior changed;
8. verify that the same run published the exact version, tag and checked downloads automatically after the successful `github-pages` deployment,
9. verify that the same run published the staged package with Trusted Publishing after checking the GitHub Release downloads, and
10. verify the npm version, `latest` tag, installable package API, and packaged icon.

The version increase in the approved PR triggers publication. For recovery only, use `.github/workflows/release.yml` on `main` with the committed version and confirmation `RELEASE`. It calls the full Pages workflow again. For authorized npm-only recovery, dispatch `.github/workflows/npm-publish.yml` on `main` with the existing stable version and confirmation `NPM_RELEASE`.

If any required check or publication step fails, stop claiming forward progress, preserve already published immutable artifacts, and diagnose the failure. Apply recoverable fixes through the same Issue branch and PR whenever the PR has not yet been merged. Report any partial release state clearly.
