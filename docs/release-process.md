# DerEditor Release Process

Version: 0.1.3

## Release policy

Releases are never triggered merely by a push or pull request. Implementing changes, committing, pushing, or opening a pull request does not authorize a merge or release.

A release may proceed only when either:

- the requester explicitly asks to merge a pull request that contains module-impacting changes, which authorizes versioning, merge, GitHub Release creation, and npm publication as one sequence;
- the requester explicitly asks to include the release in another operation; or
- the requester separately confirms that the prepared version should be released.

An explicit merge request proceeds without an additional approval prompt. Before changing the version, the agent classifies the PR paths with `scripts/release-impact.js`. If no module-impacting path changed, the PR is merged without changing the version or dispatching either release workflow. For a module-impacting PR, the agent applies the new version on the Issue branch and validates it; an exact requested version or requested increment takes precedence, otherwise the next patch version is used. The complete procedure is documented in [DerEditor Development Process](development-process.md).

Merge-only pull requests include documentation, manuals, tests, journals, CI/workflows, process rules, and development tooling when no runtime or public package contract path changes.

The GitHub Actions workflow adds an execution safeguard. Its `confirmation` input must be exactly `RELEASE`; any other value stops the job before repository changes are made. During an explicitly requested merge-and-release sequence, the agent supplies this value without asking for another confirmation.

## Starting a release

Open the repository's **Actions** page, select **Release**, and choose **Run workflow**. The workflow always checks out the repository's default branch.

Inputs:

- `version`: an optional exact stable version in `X.Y.Z` form. Do not add a `v` prefix.
- `increment`: `patch`, `minor`, or `major`; used only when `version` is omitted.
- `confirmation`: enter `RELEASE` to authorize the release.

When there is no existing GitHub Release and `version` is omitted, the version is `0.1.0` regardless of the selected increment. For later releases, the workflow reads the latest stable GitHub Release and applies the selected increment:

| Increment | Example from `1.2.3` |
| --- | --- |
| `patch` | `1.2.4` |
| `minor` | `1.3.0` |
| `major` | `2.0.0` |

An explicitly supplied version must be newer than the latest GitHub Release. Pre-release and build suffixes are not accepted.

## Workflow behavior

After confirmation, the workflow:

1. resolves and validates the version;
2. verifies version metadata in the package, Core, Viewer, README, specifications, and manuals;
3. runs `npm test`, `npm run check`, and `git diff --check`;
4. rejects the release if applying the requested version produces any unmerged metadata difference;
5. creates an annotated tag whose name is exactly the version number; and
6. creates a GitHub Release with the same version-only title and an empty description.

The workflow itself does not publish to npm, update a Wiki, or post to social media. During an explicitly requested merge-and-release sequence, the agent dispatches the separate npm workflow after this workflow succeeds. Other npm publication remains separately authorized as documented in [DerEditor npm Publishing](npm-publishing.md).

## Display format

Both the Git tag and GitHub Release title use only the version number, for example `0.1.0`. The workflow does not prepend `v`, generate release notes, or add a separate product name to the title.
