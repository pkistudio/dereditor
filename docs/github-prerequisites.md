# DerEditor GitHub Prerequisites

Version: 0.1.5

## Purpose

Complete these settings before asking an agent to run the Issue, branch, pull request, merge, GitHub Release, and npm publication workflow. The settings below preserve the explicit merge boundary while allowing all authorized steps after that instruction to proceed without another approval prompt.

## Repository access and merge method

The operator account and connected GitHub integration must have access to `pkistudio/dereditor`. The operator needs repository administration access to configure Actions, environments, and rulesets.

Under **Settings → General → Pull Requests**, enable **Allow merge commits**. The agent may use another enabled merge method when explicitly requested, but at least one method must be available.

## GitHub Actions

Allow the GitHub-owned actions and the commit-pinned `pkistudio/managedrules`
workflow `.github/workflows/pages-release.yml` and actions `stage-pages`,
`stage-npm` and `publish-npm`. Review and update all pins together.
Pull requests can only validate and package. The Pages job uses `pages: write`
and OIDC. Only the GitHub Release job uses `contents: write`. The npm job has
`contents: read` and `id-token: write`, runs in the `npm` environment, and
uses Trusted Publishing. The automatic path needs no personal access token.

Keep the scoped workflow permissions enabled under **Settings → Actions → General**. No PR creation or approval permission is required.

## GitHub Pages

Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**. Do not select **Deploy from a branch** and do not create a `gh-pages` branch; `.github/workflows/pages.yml` uploads only `app/static/` as the Pages artifact.

`npm-publish.yml` calls this workflow after every push to `main`, validates the repository, deploys the static application, and downloads every public file to compare it byte-for-byte with `app/static/`. Its expected public URL is:

```text
https://pkistudio.github.io/dereditor/
```

Before the first deployment, open **Settings → Environments** and create an environment named exactly `github-pages` if it does not already exist. Open that environment and configure:

- **Deployment branches and tags**: select branches and tags, then allow only branch `main`;
- **Required reviewers**: none;
- **Wait timer**: none;
- **Custom protection rules**: none; and
- **Environment secrets and variables**: none.

Confirm under **Settings → Pages** that the site reports a successful deployment and uses HTTPS. A custom domain and `CNAME` file are not required. The release job depends on successful deployment and verification of the exact default-branch commit.

## `main` branch ruleset

When repository rulesets are available for the repository plan, open **Settings → Rules → Rulesets** and create an active branch ruleset targeting the default branch. Recommended rules:

- require a pull request before merging;
- require the `Test` status check from the `CI` workflow;
- block force pushes; and
- allow zero required approving reviews so an explicit requester merge instruction does not introduce a second approval requirement.

Do not grant a general bypass unless repository administration requires one. If a tag ruleset protects numeric release tags, explicitly allow the GitHub Actions app used by the Release workflow to create them. GitHub describes PR and status-check rules in [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).

The Pages and release workflow does not commit to `main`. A module-impacting PR must contain synchronized version metadata before merge; the workflow rejects an unsynchronized default branch before creating a tag.

## Codespaces workflow-dispatch token

The token automatically injected into a Codespace may be unable to dispatch Actions workflows. Create a fine-grained personal access token at **Settings → Developer settings → Personal access tokens → Fine-grained tokens** with:

| Setting | Value |
| --- | --- |
| Resource owner | `pkistudio` |
| Repository access | Only `dereditor` |
| Repository permission | Actions: Read and write |
| Repository permission | Contents: Read-only |
| Expiration | The shortest practical period |

The workflow-dispatch REST endpoint requires **Actions: write**. See [REST API endpoints for workflows](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event).

Store the token as a user-level Codespaces secret:

1. open personal **Settings → Codespaces**;
2. create a secret named `DEREDITOR_GH_TOKEN`;
3. grant it access only to `pkistudio/dereditor`; and
4. stop and restart the Codespace after creating or changing it.

Do not place the token in the repository, an Actions secret, the npm environment, or shell history. GitHub documents repository selection and restart behavior in [Managing account-specific Codespaces secrets](https://docs.github.com/en/codespaces/managing-your-codespaces/managing-your-account-specific-secrets-for-github-codespaces).

Verify presence without printing the token:

```sh
test -n "${DEREDITOR_GH_TOKEN:-}" && echo "dispatch token available"
GH_TOKEN="$DEREDITOR_GH_TOKEN" gh workflow list --repo pkistudio/dereditor
```

The standard Codespaces repository token continues to handle Git operations. The dedicated token is selected only for workflow dispatch commands.

## GitHub `npm` environment

Under **Settings → Environments**, create an environment whose name is exactly `npm` and configure:

- **Deployment branches and tags**: select branches and tags, then allow only branch `main` with no tag rules;
- **Required reviewers**: none;
- **Wait timer**: none;
- **Custom protection rules**: none unless they complete without human approval; and
- **Environment secrets**: none.

Automatic npm publication and confirmed recovery both run from `main`. Recovery checks out the release tag only in a read-only job. Required reviewers or a wait timer would intentionally pause the workflow and conflict with the no-additional-approval merge sequence. See [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).

## npm Trusted Publishing

In the npmjs.com settings for `@pkistudio/dereditor`, configure the GitHub Actions Trusted Publisher with these exact, case-sensitive values:

| Field | Value |
| --- | --- |
| Organization or user | `pkistudio` |
| Repository | `dereditor` |
| Workflow filename | `npm-publish.yml` |
| Environment name | `npm` |
| Allowed action | `npm publish` |

Trusted Publishing requires a GitHub-hosted runner, `id-token: write`, a matching workflow identity, and a supported npm CLI. The product workflow and pinned publishing action provide these requirements. npm documents the requirements in [Trusted publishing for npm packages](https://docs.npmjs.com/trusted-publishers/).

After Trusted Publishing succeeds:

- remove the GitHub environment secret `NPM_TOKEN`;
- revoke any bootstrap npm token; and
- set npm **Publishing access** to require two-factor authentication and disallow tokens.

## Readiness checklist

- Actions are enabled and both GitHub-owned actions are allowed.
- Pages uses **GitHub Actions** as its source and serves `https://pkistudio.github.io/dereditor/` over HTTPS.
- The `github-pages` environment allows only `main` and has no manual gate or secrets.
- The `main` ruleset requires a PR and the `Test` check, but not a human review.
- `DEREDITOR_GH_TOKEN` exists as a Codespaces secret and can list workflows.
- The GitHub environment is named exactly `npm`, allows `main`, and has no manual gate.
- npm Trusted Publishing exactly matches the repository, workflow filename, environment, and `npm publish` action.
- No long-lived npm publish token remains.
