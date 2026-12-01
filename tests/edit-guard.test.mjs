import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scriptedSourceEdit } from "../hooks/edit-guard-lib.mjs";

const HOOK = fileURLToPath(new URL("../hooks/edit-guard.mjs", import.meta.url));
const run = (command) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }), encoding: "utf8" });

// Commands like the ones that broke code in the Recall project.
const BLOCKED = [
  "sed -i 's/max = 320/max = 290/' src/lib/feed.ts",
  'cd app && sed -i.bak -e "s/a/b/" "src/app/(tabs)/discover.tsx"',
  "perl -pi -e 's/foo/bar/' main.py",
  "node - <<'EOF'\nconst fs=require('fs');const f='src/lib/bank.ts';let s=fs.readFileSync(f,'utf8');fs.writeFileSync(f,s.replace('a','b'));\nEOF",
  `node -e 'require("fs").writeFileSync("hooks/lessons-lib.mjs", "x")'`,
  "python -c \"open('app/main.py','w').write('x')\"",
];

// Everyday commands that must keep working.
const ALLOWED = [
  "sed -n 1,40p src/app/play.tsx",
  "grep -n writeFileSync hooks/format.mjs",
  "sed -i 's/- \[ \]/- [x]/' REQUIREMENTS.md",
  `node -e 'const fs=require("fs");const p=JSON.parse(fs.readFileSync("package.json"));p.scripts.e2e="playwright test";fs.writeFileSync("package.json",JSON.stringify(p,null,2))'`,
  `node -e 'import("./hooks/lessons-lib.mjs").then(({renderManifest})=>require("fs").writeFileSync("C:/lessons/quizzes.json",renderManifest([],{})))'`,
  "node scripts/validate-bank.mjs bank/x.draft.json",
  "npx prettier --write src/app/play.tsx",
  "cat src/lib/feed.ts",
  "git add src/lib/feed.ts && git commit -m 'Fix feed.ts'",
  // A script editing Markdown whose text mentions a code file (a false positive found on 2026-12-01).
  "node - <<'EOF'\nconst fs=require('fs');const f='skills/x/SKILL.md';let s=fs.readFileSync(f,'utf8');s=s.replace('a','stage `web/src/content/site.ts` too');fs.writeFileSync(f,s);\nEOF",
];

test("blocks scripted rewrites of source files", () => {
  for (const cmd of BLOCKED) assert.ok(scriptedSourceEdit(cmd), cmd);
});

test("lets normal commands and data-file scripts through", () => {
  for (const cmd of ALLOWED) assert.equal(scriptedSourceEdit(cmd), null, cmd);
});

test("the hook denies with a reason, and stays silent otherwise", () => {
  const denied = run(BLOCKED[0]);
  assert.equal(denied.status, 0);
  const out = JSON.parse(denied.stdout);
  assert.equal(out.hookSpecificOutput.permissionDecision, "deny");
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /Edit tool/);
  const allowed = run(ALLOWED[0]);
  assert.equal(allowed.status, 0);
  assert.equal(allowed.stdout, "");
  assert.equal(spawnSync(process.execPath, [HOOK], { input: "not json", encoding: "utf8" }).status, 0);
});
