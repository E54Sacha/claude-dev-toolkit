# Plan: Project 0, `claude-dev-toolkit`

A personal Claude Code plugin that you build once and use in every other project. It turns your way of working (scope → build → understand → ship → revise) into reusable tools, so you never have to repeat the same instructions to Claude.

**Time:** 1 day for the first version (≈ 8 h of focused work), then small improvements after each project.

**Progress:** ✅ Step 1 · ✅ Step 2 · ✅ Step 3 · ✅ Step 4 · ✅ Step 5 · ✅ Step 6 · ✅ Step 7 · 🔁 Step 8 (ongoing)

---

## 1. What you'll have at the end

- A public GitHub repo that anyone can install with two commands:
  ```
  /plugin marketplace add E54Sacha/claude-dev-toolkit
  /plugin install claude-dev-toolkit@claude-dev-toolkit
  ```
- Inside it:

| Piece | Type | What it does for you |
|---|---|---|
| `scope-project` | 📘 Skill | Asks you questions about an idea, then writes `REQUIREMENTS.md` (must / nice-to-have / out of scope, day-by-day plan, definition of done) |
| `tutor` | 🤖 Subagent | Teaches any topic (project code, CS, maths, physics…) in a short beginner lesson with a quiz. Saves it to the public `lessons` repo |
| `lessons-sync` | 🪝 Hook | Checks each new lesson's quiz, rebuilds the lessons home page and pushes it to the `lessons` repo automatically |
| `write-readme` | 📘 Skill | Writes a standard README: pitch, demo GIF slot, Mermaid diagram, how to run, what I learned |
| `learning-log` | 📘 Skill | At the end of a session, adds what you learned to `LEARNINGS.md` |
| `interview-prep` | 📘 Skill | Reads your code, asks you 10 interview questions one at a time, grades your answers |
| `release-checklist` | 📘 Skill | Walks through version bump, changelog, git tag, build, publish |
| Format hook | 🪝 Hook | After every file Claude edits, runs the right formatter automatically |

---

## 2. How it works

### The pieces, in plain words

- A **skill** is a folder with a `SKILL.md` file: a short description at the top, then instructions. Claude only reads the description at first. When your request matches it ("let's scope a new project"), it loads the full instructions. You can also call it directly: `/claude-dev-toolkit:scope-project`.
- A **subagent** is a separate Claude with its own instructions and a limited set of tools. The main Claude hands it a task ("explain the auth code"), it works in its own context, and returns a result. This keeps long explanations out of your main conversation.
- A **hook** is a command that Claude Code runs by itself on an event. Here: "after every Edit or Write, run the formatter on that file". Claude doesn't decide to run it, the tool does, so it never forgets.
- A **plugin** is the box that holds all of the above, with a `plugin.json` file describing it.
- A **marketplace** is a `marketplace.json` file that lists plugins. Putting one at the root of the repo makes the repo itself installable.

### The flow

```mermaid
flowchart LR
    A[This repo on GitHub] -->|/plugin marketplace add| B[Claude Code on your PC]
    B -->|/plugin install| C[Plugin enabled in every project]
    C --> D{You talk to Claude}
    D -->|"new idea"| E[scope-project → REQUIREMENTS.md]
    D -->|"explain this"| F[tutor → lessons repo, auto-pushed]
    D -->|Claude edits a file| G[hook → formatter runs]
    D -->|"project done"| H[write-readme, release-checklist, interview-prep]
    F --> I[Project 3: questions for the revision game]
```

### Repo structure

```
claude-dev-toolkit/
├── .claude-plugin/
│   ├── plugin.json            # name, version, description, author
│   └── marketplace.json       # makes the repo installable
├── skills/
│   ├── hello/SKILL.md         # smoke test (step 1), removed at step 7
│   ├── scope-project/
│   │   ├── SKILL.md
│   │   └── template.md        # the REQUIREMENTS.md template
│   ├── write-readme/
│   │   ├── SKILL.md
│   │   └── template.md        # the README template
│   ├── learning-log/SKILL.md
│   ├── interview-prep/SKILL.md
│   └── release-checklist/SKILL.md
├── agents/
│   └── tutor.md
├── hooks/
│   ├── hooks.json             # after Edit/Write: lessons-sync.mjs (step 3), format.mjs (step 6)
│   ├── lessons-sync.mjs       # checks + pushes new lessons to the lessons repo
│   ├── lessons-lib.mjs        # quiz validation helpers
│   └── format.mjs             # picks the formatter from the file extension
├── tests/
│   ├── lessons-lib.test.mjs   # tests for lessons validation (step 3)
│   └── format.test.mjs        # tests for the format hook (step 6)
├── README.md
├── CHANGELOG.md
└── LICENSE
```

### The dev loop you'll repeat at every step

1. Claude writes or edits a file in `skills/`, `agents/` or `hooks/`.
2. You make Claude Code reload it: restart Claude Code (if changes don't show up, run `/plugin marketplace update claude-dev-toolkit`, then restart).
3. Optional check: `claude plugin validate .` from the repo folder catches broken manifests and frontmatter.
4. You run the test prompts listed in the step's **Test checklist**.
5. If something is off, you tell Claude what was wrong, it edits, back to 2.
6. When the checklist passes: one commit per step (`git commit -m "Add scope-project skill"`).

---

## 3. The steps

Each step has: **sub-tasks** (who does what), **file contents** (the key parts, not every word), a **test checklist** (what to type, what you should see), and **concepts** (what you learn, with self-check questions). Do them in order: each one is testable before moving on.

---

### Step 1: Skeleton plugin, installed locally ✅ DONE

> **Summary:** Create the smallest plugin that Claude Code can load: the two manifest files and one "hello" test skill. It proves the install path works before you write any real feature. **Result:** the plugin installs locally and `/claude-dev-toolkit:hello` answers.

**Created:**
- `.claude-plugin/plugin.json`: name `claude-dev-toolkit`, version `0.1.0`, description, author `E54Sacha`, repo URL, license `MIT`.
- `.claude-plugin/marketplace.json`: marketplace named `claude-dev-toolkit`, one plugin with `"source": "./"` (the plugin is the repo itself).
- `skills/hello/SKILL.md`: replies with a fixed "✅ claude-dev-toolkit is loaded" message.

**Verified:** the plugin is installed, `claude-dev-toolkit:hello` shows up in the skill list and runs.

**Leftovers:**
- [x] Add a `LICENSE` file (MIT), since `plugin.json` already says MIT. Committed as `a184e8e Add MIT license`.
- [x] Add a License section to the README. Committed as `ad91543 Add license section to README`.
- [ ] Commit the skeleton: `git add .claude-plugin skills PLAN.md && git commit -m "Add plugin skeleton and hello skill"`.
- [ ] Push to GitHub (the repo stays private until Step 7).

**Concepts:**
- `plugin.json` describes **one plugin**; `marketplace.json` is a **catalog** that can list many. Here the repo is both at once.
- Claude Code finds components by folder convention: `skills/*/SKILL.md`, `agents/*.md`, `hooks/hooks.json`. No registration code.
- Plugin skills are namespaced: `/claude-dev-toolkit:hello`, so they never clash with another plugin's `hello`.

**Self-check:** Why does the marketplace say `"source": "./"`? What would change if the plugin lived in a `plugins/toolkit/` subfolder?

---

### Step 2: `scope-project` skill ✅ DONE

> **Summary:** Write the skill that turns a vague idea into a clear `REQUIREMENTS.md`. It asks you grouped questions first, pushes back if the scope is too big for the time you have, then fills a fixed template. Every later project starts with it. **Result:** a one-line idea becomes a plan you'd actually follow.

**Sub-tasks:**

| # | Who | Task | Time |
|---|---|---|---|
| 2.1 | Claude | Write `skills/scope-project/template.md` (the REQUIREMENTS.md template below) | 10 min |
| 2.2 | Claude | Write `skills/scope-project/SKILL.md` (frontmatter + 4 phases below) | 20 min |
| 2.3 | You | Run it on Project 1 (portfolio) in an empty test folder | 20 min |
| 2.4 | You | Note what was wrong: questions missing, too many, plan unrealistic | 10 min |
| 2.5 | Claude | Fix the skill from your notes | 15 min |
| 2.6 | You | Run it again on a different idea (Project 4, CHIP-8) to check it's not overfitted to the portfolio | 15 min |

**`SKILL.md`, key parts:**

```markdown
---
name: scope-project
description: Turns a project idea into a REQUIREMENTS.md by asking questions first. Use when the user wants to scope, plan, or start a new project, says "new project idea", "plan this", "what should v1 include", or describes an app they want to build.
---

# Scope a project

## Phase 1: Understand (ask, don't write)
Ask ALL these questions in ONE grouped message (use the question tool if available),
each with your recommendation:
1. Goal: what problem does it solve, for whom?
2. Why: portfolio piece, learning, real users?
3. Must-haves (max 5), nice-to-haves, explicitly out of scope
4. Time budget (days, hours per day)
5. Tech constraints: imposed stack, platforms, hosting, budget
6. Definition of done: what must work in the demo?
Do not write any file during this phase.

## Phase 2: Challenge
Estimate each must-have in hours. If the total exceeds the time budget by >20%,
say so and propose what to cut or move to nice-to-have. Wait for the answer.

## Phase 3: Write
Fill template.md (same folder as this file) and save it as REQUIREMENTS.md
at the project root. If one exists, ask before overwriting.

## Phase 4: Hand off
Show a 5-line summary and ask: "Start day 1?"
```

**`template.md`, sections:**

```markdown
# <Project name>: Requirements
> One-sentence pitch.

## Goal and audience
## Must-have (v1)            ← each with an estimate in hours
## Nice-to-have (v1.1+)
## Out of scope              ← things you'll be tempted to add but won't
## Tech stack                ← each choice with one line of "why"
## Day-by-day plan           ← Day 1 / Day 2 / Day 3, each ending on something demoable
## Definition of done        ← checkboxes, all testable
## Risks                     ← risk → what to do if it happens
```

**Test checklist:**

| Type this | You should see |
|---|---|
| "I have an idea: a personal portfolio website" (no slash command) | The skill triggers by itself, asks grouped questions, **no file written yet** |
| Answer with a scope that's clearly too big for 2 days | Claude pushes back and proposes cuts |
| Accept the cuts | `REQUIREMENTS.md` appears, every section of the template filled |
| `/claude-dev-toolkit:scope-project` in a folder that already has a REQUIREMENTS.md | It asks before overwriting |
| "fix this typo in my code" | The skill does **not** trigger |

**Concepts:**
- **Progressive disclosure:** only the `description` is always in Claude's context; the body loads when needed, `template.md` only when Phase 3 reads it. That's why skills are cheap even when you have dozens.
- **The description decides triggering.** It must contain the words you actually type. Bad: "Project scoping helper." Good: the one above.
- Phases with explicit "wait" points stop Claude from rushing to write files.

**Self-check:** Why put the template in a separate file instead of inside `SKILL.md`? What happens if two skills have overlapping descriptions?

---

### Step 3: `tutor` subagent + lessons repo ✅ DONE

> **Summary:** Create a separate Claude whose only job is to teach you any topic (code from a project, or a general subject like maths or physics) with a short beginner lesson and a quiz. Every lesson is saved to a public `lessons` repo, sorted by subject and topic, and a hook checks it and pushes it to GitHub automatically. The quizzes are also saved as JSON, so the revision game (Project 3) can use them as its question bank. **Result:** you understand what you build, and every lesson is published and ready for the game.

**Sub-tasks:**

| # | Who | Task | Status |
|---|---|---|---|
| 3.1 | Claude | Write `agents/tutor.md` (frontmatter + lesson template) | ✅ |
| 3.2 | You | Ask the tutor to explain some code | ✅ "Explain how the scope-project skill works" |
| 3.3 | You | Read a lesson, then try to answer its quiz without looking | ⬜ |
| 3.4 | Claude | Adjust from your feedback | ✅ 7 rounds (see below) |
| 3.5 | You | Check where the file landed | ✅ |
| 3.6 | You | Restart, test on a new topic: "Explain how the tutor subagent works" | ✅ 56-line lesson, 9 general questions |
| 3.7 | Claude | Create the `lessons` repo (public, [github.com/E54Sacha/lessons](https://github.com/E54Sacha/lessons)), move the 2 lessons there, add quiz JSON | ✅ |
| 3.8 | Claude | Write the `lessons-sync` hook + tests (`node --test tests/`) | ✅ 5 tests pass |
| 3.9 | You | Restart, then ask for a lesson on a non-code topic, e.g. "Teach me about matrices" | ✅ Pushed as `Add lesson: maths/linear-algebra/matrices` |
| 3.10 | Claude | Make the hook report its result to `tutor` (it pushed, but `tutor` couldn't see it) | ✅ |
| 3.11 | Claude | Turn lessons into illustrated HTML pages (SVG drawings, Mermaid diagrams, KaTeX formulas, callouts), shared style, auto-built `index.html`, GitHub Pages at [e54sacha.github.io/lessons](https://e54sacha.github.io/lessons/); convert the 3 existing lessons. `.quiz.json` unchanged | ✅ |
| 3.12 | You | Restart, ask for a new lesson, check it has at least one drawing and looks right on the site | ✅ "Teach me about Newton's laws": drawing, flowchart, formulas, 12 questions, pushed |
| 3.13 | Claude | Modern illustrations inspired by a slide-deck plugin: HTML/CSS diagram kit (flows, decisions, timelines, layers, compare, stats) with Font Awesome icons instead of Mermaid; optional quiz pictures (inline SVG in `"figure"`, checked by the hook); 4 lessons rebuilt | ✅ |
| 3.14 | You | Restart, ask for a new lesson, check the illustrations look like the Newton one | ✅ "Atoms and elements" (new chemistry subject): atom drawing, mini periodic table, kit diagrams, 2 quiz pictures |

**What the tests taught us (task 3.4):** the first version wrote a 167-line, project-specific lesson with interview-level questions. After your feedback, `tutor` now:
1. writes for a **beginner** student (first years), not junior / internship level;
2. teaches the **general topic**, with one example ("Claude Code skills", not "the scope-project skill");
3. stays **short and simple**: about 80 lines max, one snippet of 15 lines max, everyday words;
4. asks quiz questions about the **main topic in general**: "How does Claude decide when to use a skill?", not "What does the scope-project description say?" (too specific) and not "What is a template?" (off topic);
5. asks **1-2 questions per key idea**, with no maximum;
6. **mixes formats** (open, true or false, multiple choice, fill in the blank) without labelling them;
7. teaches **any topic**, not only code, and saves everything to the **lessons repo**.

**The lessons repo** (`C:/Side_project/lessons`, public):

```
lessons/
├── .lessons-repo                  # marker: the hook only acts inside this repo
├── subjects.json                  # allowed subjects: cs, maths, physics, finance, general-knowledge
├── schema/quiz.schema.json        # format of every .quiz.json
├── README.md
└── cs/
    └── claude-code/
        ├── skills.md              # lesson (metadata header + sections + quiz)
        ├── skills.quiz.json       # same quiz, structured for the game
        ├── subagents.md
        └── subagents.quiz.json
```

**Quiz JSON, per question:** `id`, `type` (`open` / `true_false` / `multiple_choice` / `fill_blank`), `question`, `answer` (text, boolean, option index 0-3, or the missing word), `options` (multiple choice), `accept` (other spellings for fill in the blank), `explanation`.

**`agents/tutor.md`, key parts:**

```markdown
---
name: tutor
description: Teaches a beginner any topic (code from the current project, or a general subject
  like CS, maths, physics, finance or general knowledge) with a short lesson and a quiz, saved to
  the lessons repo. Use when the user asks to explain, teach, or walk through code ... or a concept.
tools: Read, Grep, Glob, Write
---

- Read subjects.json; save to C:/Side_project/lessons/<subject>/<topic>/<lesson>.html, then .quiz.json
- Copy head + scripts from the reference lesson (newtons-laws.html); illustration kit (flows, decisions, timelines, layers, compare, stats + icons), $$ formulas $$, callouts, optional quiz pictures
- Teach the topic in general, then ONE example (code snippet, or a worked example with numbers)
- Short sentences, everyday words, about 80 lines max. Write only these two files.

Page: header · The idea · Key words · How it works · Example · Why use it ·
Other ways · Quiz (+ answers in <details>) · optional: Things worth noticing, What to ask about next
```

**The `lessons-sync` hook** (`hooks/hooks.json` → `hooks/lessons-sync.mjs`, helpers in `hooks/lessons-lib.mjs`):
1. Runs after every Write/Edit. Ignores everything except a `.quiz.json` inside a folder with `.lessons-repo`.
2. Checks the quiz: right folder depth, subject in `subjects.json`, fields match the folder, valid answer for each question type, the `.md` exists.
3. Invalid → exit code 2: the errors are shown to `tutor`, which fixes the file and writes it again.
4. Valid → `git add` both files, commit `Add lesson: <subject>/<topic>/<lesson>`, push. If the push fails (offline), it warns and the lesson goes with the next push.

**Test checklist:**

| Do this | You should see |
|---|---|
| `node --test tests/` | 5 tests pass |
| Restart, then "Teach me about matrices" | A lesson at `lessons/maths/linear-algebra/matrices.html` + `.quiz.json`, with a worked example using numbers |
| `git -C C:/Side_project/lessons log --oneline -1` | `Add lesson: maths/linear-algebra/matrices` |
| Open github.com/E54Sacha/lessons | The new lesson is there |
| `git status` in the project you were in | **Nothing changed** |

**Concepts:**
- **Separate context window:** the subagent reads lots of files without filling your main conversation. You get back only the result.
- **Least privilege:** `tutor` has no shell, so it can't push by itself; the hook does it. The "write only these two files" rule is still an instruction, not a hard limit.
- **Validation at the boundary:** the hook refuses bad data before it reaches the repo, so the game never has to deal with broken quizzes.
- **Iterating on a prompt:** the first version is never right. Test on a real case, note what's wrong, change one rule at a time.

**Self-check:** Why does the hook push instead of `tutor`? Why does `tutor` write the `.md` before the `.quiz.json`? What happens if a quiz has a multiple-choice answer of 5?

---

### Step 4: `write-readme` and `learning-log` ✅ DONE

> **Summary:** Two documentation skills. `write-readme` builds a portfolio-ready README from a fixed template, using only what really exists in the code. `learning-log` adds what you learned in the session to `LEARNINGS.md`, after you confirm. **Result:** every repo is presentable and shows what you learned on it.

**Sub-tasks:**

| # | Who | Task | Time |
|---|---|---|---|
| 4.1 | Claude | Write `skills/write-readme/template.md` and `SKILL.md` | 15 min |
| 4.2 | Claude | Write `skills/learning-log/SKILL.md` | 10 min |
| 4.3 | You | Run `write-readme` on this toolkit's own README | 15 min |
| 4.4 | You | Run `learning-log` at the end of today's session | 10 min |
| 4.5 | Claude | Fix what you didn't like | 10 min |

**`write-readme`, key parts:**

```markdown
---
name: write-readme
description: Writes or rewrites a project README from a standard portfolio template. Use when the user asks for a README, to document the project, or to make the repo presentable.
---
1. Read the project: package files, entry points, folder structure, REQUIREMENTS.md and LEARNINGS.md if present.
2. Fill template.md. Never invent features: only what exists in the code.
3. Leave clear placeholders for what only the user can provide: <!-- TODO: demo GIF -->.
4. The Mermaid diagram shows the real components and data flow, max ~10 nodes.
5. Show a diff if a README already exists, and ask before overwriting.
```

README template sections: **Title + one-line pitch** → **Demo GIF slot** → **Tech badges** → **Features** (3-6 bullets) → **Architecture** (Mermaid) → **Run it locally** (copy-pasteable commands) → **What I learned / what I'd do differently** → **License**.

**`learning-log`, key parts:**

```markdown
---
name: learning-log
description: Adds what the user learned this session to LEARNINGS.md. Use at the end of a work session, or when the user says "log what I learned", "wrap up", or "end of session".
---
1. Look back at this conversation: new concepts, bugs fixed and their cause, decisions and why.
2. Propose 3-6 entries to the user. Let them edit or remove before writing.
3. Append (never rewrite old entries) to LEARNINGS.md at the project root:

## YYYY-MM-DD
- **Concept:** <name> — <one-line explanation in my words>
- **Bug:** <symptom> → <real cause> → <fix>
- **Decision:** <choice> because <reason>
```

**Test checklist:**

| Type this | You should see |
|---|---|
| "Write a README for this repo" | README with all template sections, Mermaid renders on GitHub (paste it in a GitHub preview or VS Code Markdown preview) |
| Look for invented features | None: only things that exist (it shouldn't claim `tutor` works if it's not built yet) |
| "Let's wrap up, log what I learned" | 3-6 proposed entries, written only after you confirm |
| Run it twice | Second run **appends** a new dated section, old entries untouched |

**Concepts:**
- Skills can bundle **supporting files** (template.md) that Claude reads on demand.
- "Never invent" rules matter for anything a recruiter will read.

**Self-check:** Why ask for confirmation before writing `LEARNINGS.md` but not before writing an explanation in Step 3?

---

### Step 5: `interview-prep` and `release-checklist` ✅ DONE

> **Summary:** `interview-prep` runs a mock interview on your project: 10 questions one at a time, each answer graded, then a score and topics to revise. `release-checklist` walks through a release in order and stops for your OK before anything public; only you can start it. **Result:** you can defend your project in an interview and release versions safely.

**Sub-tasks:**

| # | Who | Task | Time |
|---|---|---|---|
| 5.1 | Claude | Write `skills/interview-prep/SKILL.md` | 15 min |
| 5.2 | Claude | Write `skills/release-checklist/SKILL.md` | 15 min |
| 5.3 | You | Do a full `interview-prep` session on this repo (10 questions) | 20 min |
| 5.4 | You | Dry-run `release-checklist` and stop at the first "public" step | 10 min |

**`interview-prep`, key parts:**

```markdown
---
name: interview-prep
description: Mock technical interview about the current project. Use when the user wants interview practice, to be quizzed on their code, or asks "test me on this project".
argument-hint: "[harder]"
---
1. Read the project (README, REQUIREMENTS.md, main source files).
2. Prepare 10 questions mixing: 3 "explain how X works", 3 "why did you choose X over Y",
   2 "what would break if...", 2 "how would you scale/improve...".
   Level: junior / internship. If the argument is "harder": mid-level, deeper follow-ups.
3. Ask ONE question at a time. Wait for the answer. Never show the next question early.
4. After each answer: Correct / Partial / Wrong, what was missing, the ideal answer in 3-5 lines.
5. At the end: score /10, the 3 topics to revise, and which file to reread for each.
```

**`release-checklist`, key parts:**

```markdown
---
name: release-checklist
description: Step-by-step release of a new version. Use when the user wants to release, publish, tag, or ship a version.
disable-model-invocation: true
---
Go through these steps IN ORDER. Show the status of each. Stop on any failure.
1. Working tree clean? (git status)
2. Tests pass? (find and run the project's test command)
3. Choose version: show current version, propose patch/minor/major with reasons, wait for choice.
4. Bump version in every manifest (package.json, plugin.json, marketplace.json, pyproject.toml…), then grep for the old version to catch any other file that hard-codes it.
5. Update CHANGELOG.md: new section from commits since the last tag (git log <last-tag>..HEAD).
6. Commit "Release vX.Y.Z".
7. ⚠️ STOP. Ask for explicit confirmation before anything public.
8. git tag vX.Y.Z, git push, git push --tags.
9. Build/publish if the project has a publish step. Show the command first.
```

**Test checklist:**

| Type this | You should see |
|---|---|
| "Test me on this project" | One question only, then it waits |
| Give a deliberately wrong answer | "Wrong", with what was missing and the ideal answer |
| Finish the 10 questions | Score + 3 topics + files to reread |
| `/claude-dev-toolkit:interview-prep harder` | Visibly harder questions |
| "Let's release" (no slash command) | `release-checklist` does **not** trigger by itself (`disable-model-invocation`) |
| `/claude-dev-toolkit:release-checklist` | Walks the steps, **stops at step 7** and asks |

**Concepts:**
- **Arguments:** what you type after the slash command is passed to the skill (`argument-hint` shows it in autocomplete).
- **`disable-model-invocation: true`:** only you can start the skill. Use it for anything with side effects (tags, pushes, publishing).
- **Human-in-the-loop checkpoints** before irreversible actions.

**Self-check:** Why should `interview-prep` trigger automatically but `release-checklist` not?

---

### Step 6: Format hook ✅ DONE

> **Summary:** Add a hook that Claude Code runs automatically after every file edit: a small Node script picks Prettier or Ruff from the file extension and formats the file. If the formatter isn't there, it silently does nothing. **Result:** code is always formatted, without anyone having to remember.

**Sub-tasks:**

| # | Who | Task | Time |
|---|---|---|---|
| 6.1 | Claude | Add the format hook to the existing `hooks/hooks.json` (it already has `lessons-sync`) | 5 min |
| 6.2 | Claude | Write `hooks/format.mjs` | 20 min |
| 6.3 | Claude | Write `tests/format.test.mjs` (Node's built-in `node --test`, no dependencies) | 15 min |
| 6.4 | Claude | Test in a project **with** Prettier and one **without** | ✅ JS (Write and Edit) and JSON formatted by Prettier 3.3.3; untouched without Prettier; .txt untouched; no errors |
| 6.5 | You | Test with a Python file (install Ruff with `pip install ruff` if needed) | 🟡 Without Ruff: file left as is, no error. With Ruff: not tested (Python/Ruff not installed) |

**`hooks/hooks.json`:**

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          { "type": "command", "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/format.mjs\"" }
        ]
      }
    ]
  }
}
```

**`hooks/format.mjs`, logic:**

```
1. Read the JSON event from stdin → take tool_input.file_path. No path → exit 0.
2. Extension → formatter:
     .js .jsx .ts .tsx .json .css .scss .md .html .yml .yaml → Prettier
     .py → Ruff (ruff format)
     anything else → exit 0
3. Find the formatter:
     Prettier: walk up from the file (never above the project root) to node_modules/prettier,
               and run its JS entry with node, no shell (a file name can't inject commands).
               Not found → exit 0 (don't install anything, don't use a global one).
     Ruff: absolute PATH entries outside the project only, run from the temp folder. Not found → exit 0.
4. Run it on that one file, with a 10 s timeout.
5. ALWAYS exit 0, even if the formatter fails (log the error to stderr only).
```

Why always exit 0: a non-zero exit code is shown to Claude as an error, and exit code 2 even blocks it. A formatter problem must never interrupt your work.

**Test checklist:**

| Do this | You should see |
|---|---|
| `node --test tests/` | All tests green (unknown extension, missing path, missing formatter → exit 0) |
| In a project with Prettier: ask Claude to write a badly indented `.js` file | File is formatted right after the edit |
| Same in a folder **without** Prettier | File left as is, **no error** shown |
| Ask Claude to write a messy `.py` file (Ruff installed) | File formatted |
| Edit a `.txt` file | Nothing happens |
| `/hooks` in Claude Code | The plugin's PostToolUse hook is listed |

**Concepts:**
- **Events:** `PreToolUse` (before, can block), `PostToolUse` (after), `UserPromptSubmit`, `Stop`, `SessionStart`…
- **Matcher:** a regex on the tool name.
- **stdin JSON:** the hook receives what the tool did (tool name, inputs, output, working directory).
- **`${CLAUDE_PLUGIN_ROOT}`:** the plugin's install folder, so paths work wherever it's installed.
- **Automation beats instructions:** "please format files" in a prompt is forgotten sometimes; a hook runs every single time.

**Self-check:** What would happen with `PreToolUse` instead of `PostToolUse`? Why use the project's own Prettier and not a global one?

---

### Step 7: Publish and test like a stranger ✅ DONE

> **Summary:** Clean up, finish the README and changelog, record a demo GIF, tag `v0.1.0` and make the repo public. Then remove your local copy and install from GitHub, exactly like a stranger would. **Result:** anyone can install the toolkit with two commands.

**Sub-tasks:**

| # | Who | Task | Time |
|---|---|---|---|
| 7.1 | Claude | Delete `skills/hello/` (its job is done) | ✅ |
| 7.1b | Claude | Make the lessons path configurable: `setup-lessons` skill + template, session-start hook, `~/.claude/lessons.json` | ✅ 4 new tests (19 total) |
| 7.2 | Claude | Finalize README with `write-readme`: install commands, what's inside, GIF slot | ✅ |
| 7.3 | Claude | Create `CHANGELOG.md` with a `0.1.0` section | ✅ |
| 7.4 | You | (later) Record a 30-60 s GIF of `scope-project` turning a vague idea into a plan (ScreenToGif on Windows) | 15 min |
| 7.5 | Claude | Release checklist: tests, version, changelog, tag `v0.1.0`, push, GitHub Release | ✅ [v0.1.0](https://github.com/E54Sacha/claude-dev-toolkit/releases/tag/v0.1.0) |
| 7.6 | Claude | Hide personal email in history (noreply address), make the repo public, add description and topics | ✅ |
| 7.7 | You | Remove the local install, then install from GitHub with the two commands | ✅ marked done |

**Removing the local install (7.7):** in `/plugin`, uninstall `claude-dev-toolkit` and remove the local marketplace, then restart Claude Code before installing from GitHub, so you're sure you're testing the published version.

**Test checklist:**

| Do this | You should see |
|---|---|
| `/plugin marketplace add E54Sacha/claude-dev-toolkit` | Marketplace added, no error |
| `/plugin install claude-dev-toolkit@claude-dev-toolkit` + restart | All 5 skills + tutor + hook available |
| Run one test from each previous step | Same results as locally |
| Open the repo on GitHub logged out (private window) | README renders, Mermaid diagram shows, GIF plays |

**Concepts:**
- **Semantic versioning:** MAJOR.MINOR.PATCH. `0.x` means "still changing".
- **Clean-install testing:** your machine has leftovers (local paths, cached files) that hide bugs a stranger would hit.

---

### Step 8: Keep improving (after every project)

> **Summary:** After each project, turn what you had to repeat to Claude, or the mistakes it kept making, into a new skill, a better description, a hook or a subagent. Bump the version and log it. **Result:** the toolkit grows with your projects, and the changelog tells that story.

At the end of each project, run the **`retro` skill** (*"let's do a retro"*): it asks *"what did I have to repeat to Claude, or what mistake did it keep making?"*, reads the evidence (LEARNINGS.md, git log), proposes toolkit changes and saves them in `RETRO.md` (and optionally as GitHub issues).

**v0.2.0 (released 2026-11-27):** `retro` skill ✅ written · `add-project-to-portfolio` skill ✅ written (Project 1).

**v0.3.0 (released 2026-11-27):** test gate hook ✅ (Project 2) · `go-public` skill ✅ (habit-tracker retro).

**v0.4.0 (released 2026-11-30):** `question-reviewer` subagent ✅ · `generate-questions` skill ✅ · `quizzes.json` from `lessons-sync` ✅ (Project 3, Recall).

**v0.5.0 (released 2026-11-30):** edit guard hook ✅ · scope-project polish slot ✅ · question pipeline hardening ✅ (Recall retro).

| If… | Then add… |
|---|---|
| You typed the same instructions twice | A new skill, or a section in an existing one |
| Claude triggered the wrong skill or none | A better `description` |
| Something must happen every time, no exceptions | A hook |
| A task floods your conversation with file reads | A subagent |

Each change: bump the version (patch for fixes, minor for new skills), add a line to `CHANGELOG.md`, tag. The changelog then tells the story of the toolkit growing with your projects, which is good material for interviews.

**Ideas already on the list for later versions:** `gofmt` / `clang-format` in the hook (when Projects 4 and 12 need them), a `PreToolUse` hook that blocks editing `.env` files, a `test-first` skill for TDD.

---

## 4. Definition of done for v0.1.0

- [ ] Installs from GitHub with the two commands, on a clean setup
- [ ] 5 skills, the `tutor` subagent and the format hook all pass their test checklists
- [ ] `node --test tests/` passes
- [ ] `scope-project` has been used for real on Project 1
- [ ] README with install commands, contents, and a demo GIF
- [x] `LICENSE` (MIT)
- [ ] `CHANGELOG.md` and a `v0.1.0` tag
- [ ] You can answer every self-check question above without notes, including: the difference between a skill, a subagent, a hook and a plugin

---

## 5. Decisions to make before starting

Each has a recommendation; tell me if you want something else.

| Question | Recommendation |
|---|---|
| Language of the skills and generated docs | **English.** Recruiters read the repo, and it's the norm for open source. |
| When to make the repo public | **At step 7**, once it installs cleanly. |
| Should `tutor` run automatically after each feature, or only when you ask? | **Only when you ask** at first. Automatic runs cost time and tokens; add it later if you keep forgetting. |
| Formatters supported by the hook | **Prettier and Ruff** for now; add more (e.g. `gofmt`, `clang-format`) when a project needs them. |
| `interview-prep` difficulty | **Junior / internship level**, with a "harder" option. |
| Where `LEARNINGS.md` lives | **In each project** (one per repo), so each repo shows what you learned on it. |

---

## 6. Risks and how to handle them

| Risk | What to do |
|---|---|
| A skill never triggers by itself | Its description is too vague. Rewrite it with the words you'd actually type ("scope", "new project idea", "plan this"). |
| A skill triggers when it shouldn't | Description too broad. Add "Do not use for…" or make it slash-only with `disable-model-invocation: true`. |
| Edits don't show up after a change | Restart Claude Code; if still stale, `/plugin marketplace update claude-dev-toolkit`. |
| Plugin format changes (Claude Code moves fast) | Run `claude plugin validate .` and check the current plugin docs before each step. |
| Hook breaks in some projects | The script must never fail loudly: always exit 0, skip silently when a formatter is missing. |
| Windows path issues in the hook | Quote `${CLAUDE_PLUGIN_ROOT}`, look for `prettier.cmd` on Windows, test on your machine first. |
| Too much polishing on day 1 | v0.1.0 just needs to work. Improvements come from real use in later projects (step 8). |
