// Pure helpers for edit-guard.mjs, kept separate so they can be unit-tested.

/** File types that are code: editing them through a shell script breaks escapes ("\n", regex backslashes, quotes). */
const SOURCE_EXT = "ts|tsx|js|jsx|mjs|cjs|py|java|kt|cs|go|rs|c|cc|cpp|h|hpp|swift|rb|php|vue|svelte|sh";
const SOURCE_PATH = new RegExp(`[\\w./\\\\()\\[\\]-]+\\.(?:${SOURCE_EXT})\\b`, "i");

/** In-place edits: sed -i, perl -pi / -i. */
const IN_PLACE = /\b(?:sed\s+(?:-[a-zA-Z]*\s+)*-[a-zA-Z]*i|perl\s+(?:-[a-zA-Z]*\s+)*-[a-zA-Z]*i)\b/;

/** An inline script (node -e, node - <<EOF, python -c, python - <<EOF…) that writes files. */
const INLINE_SCRIPT = /\b(?:node|deno|bun|python3?|py|ruby)\s+(?:-e|-c|--eval|-(?=\s|$|<))/;
const WRITES_FILE = /\b(?:writeFileSync|writeFile|appendFileSync|createWriteStream)\s*\(|\bopen\([^)]*["'][wa]\+?["']|\.write_text\(|File\.write\(/;

/**
 * Does this shell command rewrite a source file through a script?
 * Returns the file it found, or null. Data files (JSON, Markdown, YAML, CSV…) are never blocked.
 */
export function scriptedSourceEdit(command) {
  if (typeof command !== "string") return null;
  if (IN_PLACE.test(command)) return command.match(SOURCE_PATH)?.[0] ?? null;
  if (INLINE_SCRIPT.test(command) && WRITES_FILE.test(command)) {
    // A script may import code to use it (and only write JSON): module paths don't count as written files.
    const withoutImports = command.replace(/\b(?:import|require)\s*\(\s*(["'`])[^"'`]*\1\s*\)|\bfrom\s+(["'`])[^"'`]*\2/g, "");
    // Only a quoted string that IS a path counts ('src/lib/bank.ts'), not a path mentioned inside longer text
    // (a script editing a Markdown file may well talk about `site.ts`).
    // Two separate passes, double then single quotes, so nested quotes ('require("fs")', "open('a.py')")
    // never hide the path inside them.
    const isSource = new RegExp(`^${SOURCE_PATH.source}$`, "i");
    for (const quoted of [/"([^"\s]+)"/g, /'([^'\s]+)'/g]) {
      for (const [, path] of withoutImports.matchAll(quoted)) if (isSource.test(path)) return path;
    }
  }
  return null;
}

export const REASON = (file) =>
  `edit-guard: don't rewrite source code through a shell script (${file}). ` +
  "Scripts mangle escapes: a \"\\n\" becomes a real line break, regex backslashes disappear, a comment can swallow the rest of a line. " +
  "Use the Edit tool for changes (or Write for a whole new file). Scripts are still fine for data files like JSON or Markdown.";
