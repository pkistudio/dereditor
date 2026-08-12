# DerEditor Release Process

Version: 0.1.2

## Release policy

Releases are never automatic. Implementing changes, committing, or pushing does not authorize a release.

A release may proceed only when either:

- the requester explicitly asks to include the release in the same operation; or
- the requester separately confirms that the prepared version should be released.

The GitHub Actions workflow adds a final operator check. Its `confirmation` input must be exactly `RELEASE`; any other value stops the job before repository changes are made.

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
2. synchronizes version metadata in the package, Core, Viewer, README, specifications, and manuals;
3. runs `npm test`, `npm run check`, and `git diff --check`;
4. commits and pushes changed version metadata to the default branch;
5. creates an annotated tag whose name is exactly the version number; and
6. creates a GitHub Release with the same version-only title and an empty description.

The workflow does not publish to npm, update a Wiki, or post to social media. npm publication is a separately confirmed operation documented in [DerEditor npm Publishing](npm-publishing.md).

## Display format

Both the Git tag and GitHub Release title use only the version number, for example `0.1.0`. The workflow does not prepend `v`, generate release notes, or add a separate product name to the title.
