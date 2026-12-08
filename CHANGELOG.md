# Changelog

## [Unreleased]

## [0.6.0] - 2026-12-08

### Added
- **`release` skill:** releases a version end to end and publishes it: Modrinth through Minotaur for a Minecraft mod, npm, PyPI, or a GitHub release with the built file. Runs a dry run first, asks for the publish token in a private box, and stops for your OK before anything public.
- **`fabric-modding` skill:** exact versions and checked code for Fabric mods on Minecraft 26.x (Mojang names, no mappings): Gradle and Loom setup, registering items, blocks, food, creative tabs and colour variants, data generation, entities (mob type, thrown projectiles, block entity renderers, game tests, spawns, variants saved with the world, render state, model and animation), publishing to Modrinth with Minotaur, running the game, and how to check an API against the real classes instead of guessing. Written while building the Puffcap mod.
- **`fabric-modding`, from the Puffcap retro:** every feature ends with a "Try it in game" list (where to find it, the exact command, what should happen); new textures are shown enlarged next to vanilla before they go in the game; a checked recipe to capture a GIF and screenshots (open straight into a world, scenes in a datapack, ffmpeg).

### Changed
- **`release` and `fabric-modding`:** a new Modrinth project needs its environment set on the version, the AI-generated content disclosure when Claude wrote much of it, and up to a week of review.

## [0.5.1] - 2026-12-01

### Changed
- **`add-project-to-portfolio`:** knows the portfolio's new hero: asks whether a live project should be one of the featured tiles (and which one it replaces), sets where its tile leads (`heroLink`), and keeps the hero totals true (projects shipped, automated tests, recomputed from a per-project list).

### Fixed
- **Edit guard hook:** a script editing a Markdown file was blocked because its text mentioned a code file. For inline scripts, only a quoted string that is itself a code-file path now counts.

## [0.5.0] - 2026-11-30

### Added
- **Edit guard hook:** stops shell commands that rewrite source code through a script (`sed -i`, `perl -pi`, inline `node`/`python` scripts writing a code file) and tells Claude to use the Edit or Write tool instead; scripts mangled escapes five times in one project. Data files (JSON, Markdown…) are not affected.

### Changed
- **`scope-project`:** plans for apps, sites and games now end Day 1 with a test on the real target (your phone, your browser) and keep a polish slot (~15 % of the budget) before shipping, for the changes that real use always brings.
- **`generate-questions`:** checks the draft's format with the project's validator before the review (multiple-choice answers are indexes, not text), and runs at most 3 agents at the same time.
- **`question-reviewer`:** names bank questions by quiz title (`Chess:q1`) instead of by position, which could be miscounted.

## [0.4.0] - 2026-11-30

### Added
- **`generate-questions` skill:** writes quiz questions from a lesson, an article or a topic in the lessons quiz format, with a source on every question, and keeps only the ones the reviewer accepts (from the Recall revision game).
- **`question-reviewer` subagent:** fact-checks quiz questions against their source and writes a review report (verdict, problem and reason per question, rejection rate). Never fixes questions itself.
- **`quizzes.json` in the lessons repo:** `lessons-sync` now also writes the list of every quiz (title, subject, topic, number of questions, file paths), so apps can read your quizzes from the lessons site; first used by the Recall revision game.

## [0.3.0] - 2026-11-27

### Added
- **`go-public` skill:** makes a private repo public safely: author emails and secrets checked across the whole history, only the needed commits rewritten, force-push with an explicit lease, verification on GitHub, then the visibility change, each irreversible step confirmed first (from the habit-tracker retro).
- **Test gate hook:** before Claude runs `git commit`, runs the repo's tests (pytest with the folder's own `.venv`, `npm test` scripts, at the root and one level down) and blocks the commit with the failing output if they fail. Opt-in per repo through `~/.claude/test-gate.json`, since running tests runs the repo's code; a virtual environment committed inside the repo is never run.

### Changed
- **Session start:** when you ask to learn something or have it explained, Claude now hands it straight to the tutor (beginner level by default) instead of asking questions first.

## [0.2.0] - 2026-11-27

### Added
- **`retro` skill:** end-of-project retrospective that turns what had to be repeated or kept breaking into concrete toolkit changes, saved in `RETRO.md` and optionally as GitHub issues.
- **`add-project-to-portfolio` skill:** writes or updates a finished project's card on my portfolio (pitch, proof metrics, tech badges, links, in English and French) using only checkable facts, prints a resume bullet, sets the GitHub description and topics, then lints, builds, commits and pushes the site.

## [0.1.0] - 2026-11-26

First release.

### Added
- **`scope-project` skill:** turns a project idea into a `REQUIREMENTS.md`: asks grouped questions first, pushes back when the scope doesn't fit the time budget, then fills a fixed template with a day-by-day plan.
- **`tutor` subagent:** teaches any topic (code from the project, or CS, maths, physics, chemistry…) in a short, illustrated beginner lesson with a quiz in mixed formats, saved to your lessons repo.
- **`lessons-sync` hook:** checks every new lesson's quiz, rebuilds the lessons home page, then commits and pushes the lesson automatically. A broken quiz is never published: the errors go back to the tutor.
- **`setup-lessons` skill and session-start hook:** create a lessons repo from a template (or connect an existing one); its path is saved in `~/.claude/lessons.json` and given to the tutor at the start of each session.
- **Format hook:** after every edit, formats the file with the project's own Prettier or with Ruff, and does nothing when they aren't installed. Never uses a shell, never runs binaries from outside the project or planted inside it.
- **`write-readme` skill:** writes a portfolio-ready README from a template, using only what really exists in the code, and asks before overwriting.
- **`learning-log` skill:** proposes what you learned in the session and appends the entries you keep to `LEARNINGS.md`.
- **`interview-prep` skill:** mock interview on your own project, 10 questions one at a time, each answer graded, with a final score and topics to revise (`harder` for mid-level).
- **`release-checklist` skill:** step-by-step release (tests, version, changelog, tag, push) that stops for confirmation before anything public; only starts from its slash command.
- 19 tests (`node --test tests/`): quiz checks, format hook, lessons setup.
