---
name: generate-questions
description: Writes quiz questions (true/false, multiple choice, fill in the blank) from a source (a lesson, an article URL, or a topic), in the lessons-repo quiz format with a source on every question, then has the question-reviewer subagent fact-check them and keeps only the ones that pass. Use when the user wants more questions for a quiz, a game or a question bank ("generate questions about X", "add questions to the bank", "make a quiz from this article").
---

# Generate quiz questions

Goal: questions a student can trust. Generating is the easy part; the review step is what makes them good. **Never add generated questions without the review.**

## Step 1: Pin down the request (ask only what's missing)

- **Source:** a lesson (`.html` in the lessons repo), a URL (e.g. a Simple English Wikipedia article), or a topic. A topic without a source: find one first (a lesson, or a Wikipedia article) so every question can point to it.
- **Where the questions go:** a bank file (e.g. `bank/general-knowledge.json` in the game) or a lesson's `.quiz.json`.
- **How many**, and the **topic/theme** label they belong to.

## Step 2: Read the source

Read the lesson or fetch the article. Note the 5 to 10 facts worth remembering: definitions, causes, numbers that matter, common confusions. **Only write questions whose answer is in the source** (or is basic knowledge needed to read it).

## Step 3: Write the questions

Mix the types (roughly a third each): `true_false`, `multiple_choice` (exactly 4 options), `fill_blank` (one blank `_____`, a one- or two-word answer, other spellings in `accept`).

Every question has: `id` (`q1`, `q2`… unique in its quiz), `type`, `question`, `answer`, `explanation` (one or two sentences: why it's right, and for multiple choice why the most tempting wrong option is wrong).

Rules that prevent the usual problems:
- **One right answer.** No "which of these is true" where two are partly true. No "always"/"never" unless the source says so.
- **Plausible wrong options:** same kind of thing as the answer (four planets, four dates, four protocols), similar length, from the same topic. No joke options, no "all of the above".
- **Don't give it away:** the question doesn't contain the answer word, and the right option isn't the only long, detailed one.
- **Plain words**, short sentences; test understanding, not trivia (prefer "why" and "what happens" over obscure numbers).
- **Never copy whole sentences** from the source into the question: rephrase.

Format of a bank file (same question format as the lessons repo, one entry per source):

```json
{
  "version": 1,
  "quizzes": [
    {
      "subject": "general-knowledge",
      "topic": "Space",
      "title": "Black hole",
      "source": "https://simple.wikipedia.org/wiki/Black_hole",
      "questions": [ { "id": "q1", "type": "true_false", "question": "…", "answer": true, "explanation": "…" } ]
    }
  ]
}
```

Write the new questions to a **draft file** next to the target (`<target>.draft.json`), not into the target yet.

**Check the format before the review.** Run the project's validator on the draft if it has one (e.g. `node scripts/validate-bank.mjs bank/<name>.draft.json`), otherwise check by hand: multiple-choice `answer` is the **index** of the right option (0-3), never its text; `true_false` answers are booleans; every fill-in-the-blank question contains `_____`. Fix format errors now: the reviewer judges facts, not JSON.

**Many questions?** Split the work, but run **at most 3 agents at the same time** (writers or reviewers). More in parallel burns through usage limits and leaves half-finished drafts.

## Step 4: Review (mandatory)

Delegate to the `question-reviewer` subagent with the draft path and a report path (`<target>.review.json`). Then:
- `accept` → keep.
- `fix` → apply the reviewer's suggestion if it's clearly right, otherwise drop the question.
- `reject` → drop it.

Move the kept questions into the target file, renumber ids if needed, delete the draft, and run the project's validation script if it has one (e.g. `node scripts/validate-bank.mjs`). Keep the review report: its rejection rate is a useful number to show.

## Step 5: Hand off

Reply with: how many questions were generated, how many the reviewer accepted / fixed / rejected (with the rejection rate), where they were added, and one example of a rejected question with the reason (it shows why the review matters).
