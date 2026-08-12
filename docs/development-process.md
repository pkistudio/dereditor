# DerEditor Development Process

Version: 0.1.3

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

## Explicit merge request

An explicit instruction to merge a pull request authorizes the entire sequence below without an additional approval prompt:

1. ensure the Issue branch is current enough to merge safely;
2. resolve the release version from the latest stable GitHub Release;
3. use an exact requested version or requested `patch`, `minor`, or `major` increment, defaulting to `patch` when neither is specified;
4. apply the version to the Issue branch with `node scripts/prepare-release.js apply <version>`;
5. run the local test and check commands and push the version commit;
6. wait for required PR checks and fix failures on the Issue branch;
7. mark the Draft PR ready and merge it into `main`;
8. dispatch `.github/workflows/release.yml` for the exact version with confirmation `RELEASE` and verify the GitHub Release;
9. dispatch `.github/workflows/npm-publish.yml` for the same version with Trusted Publishing and confirmation `NPM_RELEASE`; and
10. verify the npm version, `latest` tag, installable package API, and packaged icon.

The `RELEASE` and `NPM_RELEASE` values remain mandatory workflow safeguards. The agent supplies them because the explicit merge request is the authorization.

If any required check or publication step fails, stop claiming forward progress, preserve already published immutable artifacts, and diagnose the failure. Apply recoverable fixes through the same Issue branch and PR whenever the PR has not yet been merged. Report any partial release state clearly.
