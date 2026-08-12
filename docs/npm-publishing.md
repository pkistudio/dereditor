# DerEditor npm Publishing

Version: 0.1.3

## Package identity

DerEditor is published as the public user-scoped package `@pkistudio/dereditor`. The `pkistudio` npm username owns the `@pkistudio` scope; an npm organization is not required.

The npm user scope and the GitHub organization happen to use the same name but are administered independently.

## Publication policy

npm publication uses a workflow separate from GitHub Release creation and is never triggered merely by a push or pull request. A request to implement, commit, push, or open a pull request does not authorize npm publication.

Publication may proceed only when either:

- the requester explicitly asks to merge a module-impacting pull request, which authorizes publishing the new merged version after its GitHub Release succeeds;
- the requester explicitly asks to include npm publication in the same operation; or
- the requester separately confirms that the selected GitHub Release should be published to npm.

An explicit merge request proceeds without an additional approval prompt for npm only when `scripts/release-impact.js` reports module-impacting changes. A merge-only PR keeps the existing version and does not dispatch this workflow. For a release, the manually dispatched `Publish to npm` workflow remains separate and requires its execution-safeguard input to be exactly `NPM_RELEASE`; the agent supplies that value as part of the authorized merge-and-release sequence described in [DerEditor Development Process](development-process.md).

## Version source

The npm workflow never calculates, commits, or tags a new version. An existing published stable GitHub Release is the version source:

- When `version` is supplied, the workflow requires a GitHub Release and tag with exactly that `X.Y.Z` value.
- When `version` is omitted, the workflow selects the latest stable GitHub Release.
- Draft releases, pre-releases, `v`-prefixed tags, and versions already present on npm are rejected.

The workflow checks out the GitHub Release tag and requires `package.json` and `package-lock.json` to contain the same version before publishing.

## GitHub environment

Create an environment named `npm` under **Settings → Environments**. Allow branch `main` and leave required reviewers and wait timers unset so an authorized merge-and-release sequence does not pause for another approval. The workflow references this environment for branch restriction and npm Trusted Publishing identity. See [DerEditor GitHub Prerequisites](github-prerequisites.md) for the complete settings.

## Initial publication

At the time this workflow was introduced, `@pkistudio/dereditor` had not been published. The first publication creates the package and must use temporary token authentication:

1. Sign in to npmjs.com as the npm user `pkistudio` and enable two-factor authentication.
2. Create a granular npm access token that can publish packages and is permitted to bypass 2FA for automation.
3. Add the token as the `NPM_TOKEN` secret in the GitHub `npm` environment, not as a plaintext repository file.
4. Run **Publish to npm** with `version` set to `0.1.0`, `authentication` set to `token-bootstrap`, and `confirmation` set to `NPM_RELEASE`.
5. Confirm that `@pkistudio/dereditor@0.1.0` is public on npmjs.com.

The `token-bootstrap` option is only a transition mechanism for the first publication. Do not keep using it after Trusted Publishing is configured.

## Trusted Publishing setup

After the initial package exists, open its settings on npmjs.com and configure a GitHub Actions Trusted Publisher with these exact values:

| Field | Value |
| --- | --- |
| Organization or user | `pkistudio` |
| Repository | `dereditor` |
| Workflow filename | `npm-publish.yml` |
| Environment name | `npm` |
| Allowed action | `npm publish` |

Then:

1. run the next npm publication with `authentication` set to `trusted`;
2. remove the GitHub `npm` environment secret named `NPM_TOKEN`;
3. revoke the temporary granular token on npmjs.com; and
4. set the npm package's publishing access to require 2FA and disallow tokens.

The workflow grants only `contents: read` and `id-token: write`, runs on a GitHub-hosted runner, and installs an npm CLI version that supports OIDC. Trusted Publishing can authenticate publication from this private repository, but npm provenance is not generated because provenance supports only public source repositories. The token bootstrap path likewise publishes without the `--provenance` flag.

## Workflow checks

Before `npm publish`, the workflow:

1. requires `NPM_RELEASE` confirmation;
2. resolves an existing stable GitHub Release;
3. checks out the matching tag;
4. verifies the package name and synchronized version;
5. rejects a version already available from the npm registry;
6. runs `npm ci`, `npm test`, and `npm run check`;
7. displays `npm pack --dry-run`; and
8. rejects generated working-tree changes.

After publishing, it reads the exact version back from the npm registry. It does not modify Git, create a GitHub Release, update a Wiki, or post to social media.
