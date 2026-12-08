---
name: release
description: Releases a new version of the current project end to end: tests, version bump, changelog, build, tag, push, then publishes where the project lives (Modrinth through Minotaur for a Minecraft mod, npm, PyPI, or a GitHub release with the built file). Stops for explicit confirmation before anything public.
disable-model-invocation: true
argument-hint: "[patch|minor|major|X.Y.Z]"
---

# Release

Goal: one command takes the project from "main is green" to "strangers can download version X.Y.Z", with a changelog a player or user can read.

Go through the steps **in order**. Before each, show a one-line status (`✅ 3/10 Version chosen: 1.0.0`). **Stop at the first failure**: explain it, suggest a fix, and wait for the user.

## 1. Working tree clean, on main

`git status` and `git branch --show-current`. Uncommitted changes: list them and stop. Not on the default branch: say so and ask. `git fetch` then compare with `origin/<branch>`; if they differ, stop and ask.

## 2. Find how this project is built and published

Read the manifests and pick the **publish target**:

| Found | Version lives in | Build + test | Publish |
|---|---|---|---|
| `build.gradle` with `com.modrinth.minotaur` | `gradle.properties` (`mod_version`) | `./gradlew build` (runs the game tests) | `./gradlew modrinth` (also syncs the README to the page body when `syncBodyFrom` is set) |
| `build.gradle` (Fabric) without Minotaur | same | same | Offer to add Minotaur first: see the `fabric-modding` skill, section "Publishing to Modrinth" |
| `package.json` (not `private`) | `package.json` + lockfile | the `test` and `build` scripts | `npm publish` |
| `pyproject.toml` | `pyproject.toml` | `pytest`, `python -m build` | `twine upload dist/*` |
| `.claude-plugin/plugin.json` | `plugin.json` + `marketplace.json` | `node --test tests/` or the repo's test script | nothing: the pushed tag is the release |
| anything else | ask | ask | a GitHub release |

In every case, also offer a **GitHub release** with the built file attached (`gh release create`), so the download exists even before a store reviews it.

Say what you found in one line ("Fabric mod, Minotaur set up, publishes to Modrinth project `puffcap`").

## 3. Build and test

Run the build + test command from the table. No tests at all: say so and ask whether to continue. Keep the path of the built file (for a Fabric mod: `build/libs/<name>-<version>.jar`, never the `-sources` jar).

## 4. Choose the version

Show the current version and the last tag (`git describe --tags --abbrev=0`). Read `git log <last-tag>..HEAD --oneline` (all commits if no tag). Propose patch, minor or major with a one-line reason. The first public release of a finished project is `1.0.0`. If the argument is `patch`, `minor`, `major` or an exact `X.Y.Z`, use it, but say if the commits suggest otherwise.

## 5. Bump the version

Change it in every place from the table. Then search the repo for the **old** version string and list other files that still hard-code it; ask before changing those. Never edit generated files.

## 6. Changelog

In `CHANGELOG.md` (create it with a `# Changelog` heading if missing), turn `## [Unreleased]` into `## [X.Y.Z] - YYYY-MM-DD` and keep an empty `## [Unreleased]` above it. Fill it from the commits, rewritten for the **people who use it**, not developers: "Spore Bombs make nearby mobs glow through walls", not "add SporeBombEntity". Subsections `### Added`, `### Changed`, `### Fixed`, empty ones dropped. For a first release, one `### Added` list of what the project does is enough.

Show the section and let the user edit it. This text is the store changelog too (Minotaur reads it from `CHANGELOG.md`).

## 7. Rebuild, dry run, commit

- Rebuild so the file carries the new version, and check its name contains `X.Y.Z`.
- If the publish step has a dry run, run it: `./gradlew modrinth -PmodrinthDryRun` (when the build reads that property; otherwise set `debugMode = true` temporarily), `npm publish --dry-run`, `twine check dist/*`. Fix anything it reports.
- Commit `gradle.properties`/manifests and `CHANGELOG.md`: `Release vX.Y.Z`.

## 8. ⚠️ STOP: confirmation before anything public

Show: the version, the changelog section, the file that will be uploaded, and exactly what happens next (tag name, branch and remote pushed, publish command and where it uploads, GitHub release yes/no). Ask: **"Tag, push and publish vX.Y.Z now?"** Do nothing until the user says yes. On no, keep the commit and explain `git reset --soft HEAD~1`.

## 9. Tag, push, publish

Run each command on its own (no `&&` chains, no pipes that hide a failure):

```bash
git tag -a vX.Y.Z -m "vX.Y.Z"
git push
git push origin vX.Y.Z
```

**Tokens:** a publish token (`MODRINTH_TOKEN`, npm, PyPI) is asked for with the secret-request tool (file delivery) and passed only to the one publish command, e.g. `MODRINTH_TOKEN="$(cat <file>)" ./gradlew modrinth`. Never ask the user to paste a token in the chat, never print it, never write it to a file in the repo. If the project's CI publishes on tags with a stored secret, say so and skip the local publish.

Then the GitHub release, with this version's changelog section as notes:

```bash
gh release create vX.Y.Z <built file> --title "<Name> X.Y.Z" --notes-file <section saved in the scratchpad>
```

## 10. Check it's live

- Modrinth: `curl -s -A "release-check" https://api.modrinth.com/v2/project/<slug>/version` lists `X.Y.Z` (a draft project's versions are hidden without a token). A new project stays **draft** until, on modrinth.com, the user sets the environment **on the version** (Edit version → Metadata → Environment: *Client and server*, required on both, for most mods), turns on the "Contains AI-generated content" disclosure if Claude wrote much of it (Settings → Disclosures), and clicks "Submit for review" (review takes up to a week); say so if `status` isn't `approved`. Until it's approved, link the GitHub release as the download.
- npm / PyPI: `npm view <name> version`, the PyPI page.
- GitHub: `gh release view vX.Y.Z`.

## Done

Reply with: the version, the tag, the links (store page, version page, GitHub release), the download badge Markdown when the store has one (Modrinth: `[![Modrinth](https://img.shields.io/modrinth/dt/<slug>?logo=modrinth&label=Modrinth)](https://modrinth.com/mod/<slug>)`), and anything left to do by hand (submit for review, screenshots on the store page).
