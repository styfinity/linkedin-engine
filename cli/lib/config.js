"use strict";
/**
 * Config + state paths for the LinkedIn Engine CLI.
 *
 * Resolution order for every setting: explicit env var  >  .linkedin-engine/config.json  >  default.
 * Nothing here ever throws on a missing file. Secrets live in env vars or an untracked config file,
 * never in the repo.
 */
const fs = require("fs");
const path = require("path");

const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const STATE_DIR = path.join(ROOT, ".linkedin-engine");
const CONFIG_PATH = path.join(STATE_DIR, "config.json");
const USAGE_PATH = path.join(STATE_DIR, "usage.json");
const OUTBOX_PATH = path.join(STATE_DIR, "outbox.json");
const TRACKER_PATH = path.join(STATE_DIR, "tracker.json");
const LOG_PATH = path.join(STATE_DIR, "activity.log");
const BRIEF_PATH = path.join(ROOT, "linkedin-brief.md");

function ensureStateDir() {
  try { fs.mkdirSync(STATE_DIR, { recursive: true }); } catch (_) {}
}

function readJson(p, fallback) {
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return fallback; }
}

function writeJson(p, value) {
  ensureStateDir();
  fs.writeFileSync(p, JSON.stringify(value, null, 2) + "\n");
}

function fileConfig() {
  return readJson(CONFIG_PATH, {});
}

/**
 * The merged, resolved config. `dailyCap` defaults to 20 - the safe ceiling for a new
 * account. `provider`/`dsn`/`apiKey`/`accountId` drive the optional send layer; with none
 * of them set, every action runs as a dry-run (drafts only, nothing leaves your machine).
 */
function getConfig() {
  const f = fileConfig();
  const cfg = {
    provider: process.env.LINKEDIN_ENGINE_PROVIDER || f.provider || "unipile",
    baseUrl: process.env.PROVIDER_BASE_URL || process.env.UNIPILE_DSN || f.baseUrl || f.dsn || "",
    apiKey: process.env.UNIPILE_API_KEY || process.env.PROVIDER_API_KEY || f.apiKey || "",
    accountId: process.env.UNIPILE_ACCOUNT_ID || f.accountId || "",
    dailyCap: Number(process.env.LINKEDIN_ENGINE_DAILY_CAP || f.dailyCap || 20),
  };
  cfg.connected = Boolean(cfg.baseUrl && cfg.apiKey && cfg.accountId);
  return cfg;
}

function saveConfig(patch) {
  const next = Object.assign({}, fileConfig(), patch);
  writeJson(CONFIG_PATH, next);
  return next;
}

function today() {
  // Local date as YYYY-MM-DD. Avoids any timezone surprises in the daily budget.
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

module.exports = {
  ROOT, STATE_DIR, CONFIG_PATH, USAGE_PATH, OUTBOX_PATH, TRACKER_PATH, LOG_PATH, BRIEF_PATH,
  ensureStateDir, readJson, writeJson, getConfig, saveConfig, today,
};
