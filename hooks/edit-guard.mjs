// PreToolUse hook on Bash: refuses shell commands that rewrite source code through a script
// (sed -i, perl -pi, node -e / python -c / heredoc scripts calling writeFileSync…), and tells Claude to use
// the Edit or Write tool instead. Born from a retro: five edits broke this way in one project.
// Anything it can't read, and every other command, is let through (exit 0, no output).
import { readFileSync } from "node:fs";
import { REASON, scriptedSourceEdit } from "./edit-guard-lib.mjs";

let event = null;
try {
  event = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
if (event?.tool_name !== "Bash") process.exit(0);

const file = scriptedSourceEdit(event.tool_input?.command);
if (!file) process.exit(0);

// "deny" cancels this command only; Claude sees the reason and can redo the change with Edit/Write.
console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: REASON(file) } }));
process.exit(0);
