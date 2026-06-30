#!/usr/bin/env node
/**
 * Styfinity LinkedIn Engine - SessionStart brief loader.
 *
 * Loads your canonical LinkedIn brief into every Claude Code session automatically,
 * so every skill writes in your voice, for your ICP, with your offer, without you
 * re-explaining any of it. Build the file once with /linkedin-onboard (or the
 * individual brief skills) and it loads from then on.
 *
 * It looks for `linkedin-brief.md` in your project (CLAUDE_PROJECT_DIR, then cwd).
 *
 * Dependency-free (Node built-ins only). Never blocks the session: on any error or
 * missing file it prints a short note and exits 0.
 */
const fs = require("fs");
const path = require("path");

function emit(additionalContext) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext,
    },
  }));
}

try {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const candidates = [
    path.join(root, "linkedin-brief.md"),
    path.join(root, ".linkedin-engine", "linkedin-brief.md"),
    path.join(process.cwd(), "linkedin-brief.md"),
  ];
  const found = candidates.find((p) => {
    try { return fs.statSync(p).isFile(); } catch { return false; }
  });

  if (!found) {
    emit(
      "The Styfinity LinkedIn Engine is active, but no linkedin-brief.md was found in this project. " +
      "Build your brief once and it will load into every session automatically, so every skill writes " +
      "in your voice, for your ICP, with your offer. Fastest path: run /linkedin-onboard. " +
      "Prefer control? Run /linkedin-icp-definer and /linkedin-voice-profiler and save the result to " +
      "linkedin-brief.md in your project root."
    );
    process.exit(0);
  }

  const brief = fs.readFileSync(found, "utf8").trim();
  emit(
    "## Canonical LinkedIn brief (loaded by the Styfinity LinkedIn Engine)\n\n" +
    "This is the single source of truth for every LinkedIn skill this session: ICP, voice profile, " +
    "offer, and buyer pains. Write in this voice, target this ICP, and do not re-ask for context it " +
    "already contains.\n\n" +
    brief
  );
  process.exit(0);
} catch (e) {
  // Never block a session on a hook error.
  emit("The Styfinity LinkedIn Engine is active. (Brief loader skipped: " + String(e && e.message || e) + ")");
  process.exit(0);
}
