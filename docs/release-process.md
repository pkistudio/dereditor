# DerEditor Release Process

Version: 0.1.4

## Release policy

Prepare a version increase only for an authorized release. Implementing changes, committing, pushing a feature branch or opening a pull request does not authorize a merge or release.

A release may proceed only when either:

- the requester explicitly asks to merge a pull request that contains module-impacting changes, which authorizes versioning, merge, GitHub Release creation, and npm publication as one sequence;
- the requester explicitly asks to include the release in another operation; or
- the requester separately confirms that the prepared version should be released.

An explicit merge request proceeds without an additional approval prompt. Before changing the version, the agent classifies the PR paths with `scripts/release-impact.js`. If no module-impacting path changed, the PR is merged without changing the version or dispatching either release workflow. For a module-impacting PR, the agent applies the new version on the Issue branch and validates it; an exact requested version or requested increment takes precedence, otherwise the next patch version is used. The complete procedure is documented in [DerEditor Development Process](development-process.md).

Merge-only pull requests include documentation, manuals, tests, journals, CI/workflows, process rules, and development tooling when no runtime or public package contract path changes.

## Prepare a version

On the approved Issue branch, replace `X.Y.Z` with the next stable version.
Run the following checks before merging.

```sh
node scripts/prepare-release.js apply X.Y.Z
npm test
npm run check
git diff --check
```

Review the synchronized package, Core, Viewer, README, specifications and
manuals. Inspect the PR download and complete a browser smoke test when public
behavior changes. Cover loading, tree display, editing, saving, OID resolution
and new-window behavior. Verify [the live application](https://pkistudio.github.io/dereditor/)
after deployment.

## Automatic publication

**Pages and GitHub Release** (`pages.yml`) handles the complete sequence.

| Event | Result |
| --- | --- |
| Pull request to `main` | Validate the site and inspect the `pki-downloads-*` artifact. No publication. |
| Push to `main` with the same version | Deploy and verify Pages only. |
| Push to `main` with a higher stable version | Verify Pages, publish the GitHub Release and check the public downloads. |
| Manual run of `pages.yml` on `main` | Redeploy and verify Pages only. |

The build checks version markers against `package.json`. The workflow compares
that version with the version at the commit before the push. It rejects a
decrease. Keep the version unchanged for maintenance that needs no release.

The [shared workflow](https://github.com/pkistudio/managedrules/blob/main/docs/pages-release.md)
checks the current `main` tip before deployment and publication. It compares
the root URL and every public file with the tested build for the exact merged
commit in the `github-pages` environment. A mismatch blocks publication.

The Git tag and release title are the bare `X.Y.Z` version. The release includes
generated notes, a link to Pages, `DerEditor-offline.zip` and `SHA256SUMS.txt`.
The ZIP preserves the site layout and includes a checksum manifest and
`README-offline.txt`. Extract it and follow the local server instructions.
The workflow checks the draft assets before publishing and downloads them again
to verify their bytes. npm publication remains a separate operation.

## Recovery

After correcting a failure, rerun failed jobs while the same commit is current.
If a later push superseded a version increase, check the new tip before retrying.
Use **Actions → Release → Run workflow** (`release.yml`) on `main` with the
exact committed `version` and confirmation `RELEASE`. With no explicit version,
`increment` selects `patch`, `minor` or `major` from the latest stable release.
The result must equal the committed version. Recovery uses the same build,
Pages verification and publication jobs.

A matching draft can resume missing uploads. A matching published release is
verified without edits. Conflicting tags, drafts, commits or assets stop the
run. Never move a published tag. Correct a published build with a new version.

## npm publication

During an explicitly requested merge of a module-impacting change, dispatch
the separate npm workflow after the GitHub Release succeeds. Apply the
[existing npm authorization and publishing rules](npm-publishing.md).
