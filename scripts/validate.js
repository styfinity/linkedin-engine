#!/usr/bin/env node
"use strict";
/**
 * Validate the LinkedIn Engine before publishing.
 *
 * Checks, across skills/ and playbooks/ and the top-level docs:
 *  1. Every skill has valid frontmatter, and its `name` matches its directory exactly.
 *  2. No em-dashes anywhere (the loudest AI tell, and a house rule).
 *  3. No banned hype vocabulary.
 *  4. No real person/company names slipped in from private source material.
 *
 * Exit 0 = clean. Exit 1 = findings (fails CI).
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const findings = [];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".git")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".md")) out.push(p);
  }
  return out;
}

const mdFiles = walk(ROOT);

// 1. skill frontmatter + name===dir
const skillsDir = path.join(ROOT, "skills");
let skillCount = 0;
for (const dir of fs.readdirSync(skillsDir)) {
  const sp = path.join(skillsDir, dir, "SKILL.md");
  if (!fs.existsSync(sp)) { findings.push(`${dir}/SKILL.md: MISSING`); continue; }
  skillCount++;
  const src = fs.readFileSync(sp, "utf8");
  const fm = src.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) { findings.push(`${sp}: no YAML frontmatter`); continue; }
  const name = (fm[1].match(/^name:\s*(.+)$/m) || [])[1];
  if (!name) findings.push(`${sp}: frontmatter missing 'name'`);
  else if (name.trim() !== dir) findings.push(`${sp}: name '${name.trim()}' != dir '${dir}'`);
  if (!/^description:\s*\S/m.test(fm[1])) findings.push(`${sp}: frontmatter missing 'description'`);
  if (!/^argument-hint:\s*\S/m.test(fm[1])) findings.push(`${sp}: frontmatter missing 'argument-hint'`);
}

// 2 + 3 + 4. content scans
const EMDASH = /—/;
const BANNED_VOCAB = /\b(delve|utilize|foster|robust|supercharge|seamless|game-changer|unlock|elevate|harness|empower|streamline|leverage|navigate|landscape)\b/i;
// distinctive proper nouns from private source material that must never appear publicly
const BANNED_NAMES = /\b(Hormozi|Sabri|Suby|Akshay|Priestley|Vizibli|Artizan|Orkka|Aruya|Marqeta|Intuita|ComOps|Treboutat|Dennica|Enduring Advantage|HobbyFluencers|Lemon Mint|TNT Growth)\b/i;
// leaked local author paths must never reach a public repo
const LEAKED_PATH = /C:\\Users\\|\/Users\/joshs|Authored the (playbook|skill) at/i;
// real skill slugs, for the cross-reference check
const realSkills = new Set(fs.readdirSync(skillsDir).filter((d) => fs.existsSync(path.join(skillsDir, d, "SKILL.md"))));

for (const f of mdFiles) {
  const rel = path.relative(ROOT, f);
  const src = fs.readFileSync(f, "utf8");
  const lines = src.split(/\r?\n/);
  // The humanizer skill + playbook legitimately LIST the banned words as the words to strip.
  // Exempt them from the vocab scan, but still check em-dashes and private names.
  const isHumanizerRef = /humanizer/i.test(rel);
  // Every playbook must be a real document, not a stub or leaked build log.
  if (/playbooks[\\/].+\.md$/.test(rel) && !/^#\s+\S/.test(lines[0] || "")) findings.push(`${rel}:1: playbook does not start with an H1 (corrupted or stub?)`);
  lines.forEach((line, i) => {
    if (EMDASH.test(line)) findings.push(`${rel}:${i + 1}: em-dash`);
    if (!isHumanizerRef) { const v = line.match(BANNED_VOCAB); if (v) findings.push(`${rel}:${i + 1}: banned word '${v[1]}'`); }
    const n = line.match(BANNED_NAMES); if (n) findings.push(`${rel}:${i + 1}: private name '${n[1]}'`);
    if (LEAKED_PATH.test(line)) findings.push(`${rel}:${i + 1}: leaked local path / build log`);
    // cross-reference: any /<group>-<slug> command-shaped ref must resolve to a real skill.
    // Skip org/repo paths (styfinity/linkedin-engine) and the plugin/external-repo names.
    const NOT_SKILLS = new Set(["linkedin-engine", "linkedin-mcp-server"]);
    for (const m of line.matchAll(/\/(linkedin|copywriting)-[a-z0-9-]+/g)) {
      const before = line[m.index - 1];
      if (before && /[A-Za-z0-9]/.test(before)) continue; // part of a path, e.g. styfinity/linkedin-engine
      const slug = m[0].slice(1);
      if (NOT_SKILLS.has(slug)) continue;
      if (!realSkills.has(slug)) findings.push(`${rel}:${i + 1}: dead skill reference '${m[0]}'`);
    }
  });
}

console.log(`Validated ${skillCount} skills, ${mdFiles.length} markdown files.`);
if (findings.length) {
  console.error(`\nFAIL - ${findings.length} finding(s):`);
  for (const x of findings) console.error("  - " + x);
  process.exit(1);
}
console.log("PASS - clean.");
