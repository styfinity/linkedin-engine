"use strict";
/**
 * The send guardrail. This is the safety mechanism behind every send command.
 *
 * LinkedIn bans accounts that send too fast. New accounts get flagged at far lower
 * volumes than aged ones. The cap defaults to 20 actions a day, which sits comfortably
 * under what a new account can sustain. Usage is tracked per local day in
 * .linkedin-engine/usage.json and resets at midnight. There is no flag to bypass the cap
 * from the CLI - if you want a higher ceiling, raise dailyCap in config, deliberately.
 */
const { USAGE_PATH, readJson, writeJson, today } = require("./config");

function loadUsage() {
  return readJson(USAGE_PATH, {});
}

function usedToday(kind) {
  const u = loadUsage();
  const day = u[today()] || {};
  return Number(day[kind] || 0);
}

function remaining(kind, cap) {
  return Math.max(0, cap - usedToday(kind));
}

function record(kind, n) {
  const u = loadUsage();
  const d = today();
  u[d] = u[d] || {};
  u[d][kind] = Number(u[d][kind] || 0) + n;
  // keep the file small: drop days older than ~30 entries
  const days = Object.keys(u).sort();
  while (days.length > 31) { delete u[days.shift()]; }
  writeJson(USAGE_PATH, u);
  return u[d][kind];
}

module.exports = { loadUsage, usedToday, remaining, record };
