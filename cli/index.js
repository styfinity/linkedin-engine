#!/usr/bin/env node
"use strict";
/**
 * li - the Styfinity LinkedIn Engine CLI.
 *
 * The skills are the brain (research, scoring, drafting, judgment). This CLI is the hands:
 * it scaffolds your brief, pulls live data when you connect a provider, queues the actions
 * you approve, and sends them under a hard daily cap. Draft-first and dry-run by default.
 *
 * Nothing here scrapes LinkedIn and nothing sends without an explicit --send flag, a
 * connected provider, and budget left in today's cap. Run `li doctor` any time.
 *
 * Dependency-free: Node 18+ built-ins only.
 */
const fs = require("fs");
const path = require("path");
const cfg = require("./lib/config");
const rate = require("./lib/rate-limit");
const provider = require("./lib/provider");

const VERSION = "1.0.0";

// ---- tiny arg parser ------------------------------------------------------
function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) { flags[key] = true; }
      else { flags[key] = next; i++; }
    } else positional.push(a);
  }
  return { positional, flags };
}

function out(o) { console.log(typeof o === "string" ? o : JSON.stringify(o, null, 2)); }
function logActivity(line) {
  cfg.ensureStateDir();
  fs.appendFileSync(cfg.LOG_PATH, `${cfg.today()} ${line}\n`);
}
function loadOutbox() { return cfg.readJson(cfg.OUTBOX_PATH, { connections: [], messages: [] }); }
function saveOutbox(o) { cfg.writeJson(cfg.OUTBOX_PATH, o); }

// ---- commands -------------------------------------------------------------
const commands = {
  version() { out(`linkedin-engine ${VERSION}`); },

  help() { out(HELP); },

  init() {
    cfg.ensureStateDir();
    if (!fs.existsSync(cfg.BRIEF_PATH)) {
      const example = path.join(__dirname, "..", "linkedin-brief.example.md");
      try { fs.copyFileSync(example, cfg.BRIEF_PATH); }
      catch (_) { fs.writeFileSync(cfg.BRIEF_PATH, "# LinkedIn brief\n\nRun /linkedin-onboard in Claude Code to fill this in.\n"); }
      out("Created linkedin-brief.md - fill it in with /linkedin-onboard.");
    } else out("linkedin-brief.md already exists, left as is.");
    if (!fs.existsSync(cfg.CONFIG_PATH)) {
      cfg.writeJson(cfg.CONFIG_PATH, { provider: "unipile", baseUrl: "", apiKey: "", accountId: "", dailyCap: 20 });
      out("Created .linkedin-engine/config.json - add it to .gitignore, it holds secrets. Run `li connect` to fill it.");
    }
    out("Done. Next: build your brief with /linkedin-onboard, then `li doctor`.");
  },

  connect(flags) {
    const patch = {};
    if (flags.dsn || flags["base-url"]) patch.baseUrl = flags.dsn || flags["base-url"];
    if (flags["api-key"]) patch.apiKey = String(flags["api-key"]);
    if (flags.account) patch.accountId = String(flags.account);
    if (flags.provider) patch.provider = String(flags.provider);
    if (flags.cap) patch.dailyCap = Number(flags.cap);
    if (Object.keys(patch).length === 0) {
      out("Usage: li connect --dsn <provider-base-url> --api-key <key> --account <account-id> [--cap 20]");
      out("Or set UNIPILE_DSN, UNIPILE_API_KEY, UNIPILE_ACCOUNT_ID as env vars (preferred for secrets).");
      return;
    }
    cfg.saveConfig(patch);
    out("Saved to .linkedin-engine/config.json. Keep that file out of git. Run `li doctor` to verify.");
  },

  doctor() {
    const c = cfg.getConfig();
    const nodeOk = Number(process.versions.node.split(".")[0]) >= 18;
    const lines = [];
    lines.push(`Node:            ${process.versions.node} ${nodeOk ? "ok" : "TOO OLD - need 18+ for the send layer"}`);
    lines.push(`global fetch:    ${typeof fetch === "function" ? "available" : "missing (Node 18+)"}`);
    lines.push(`Brief:           ${fs.existsSync(cfg.BRIEF_PATH) ? "linkedin-brief.md found" : "MISSING - run /linkedin-onboard"}`);
    lines.push(`Provider:        ${c.provider}`);
    lines.push(`Connected:       ${c.connected ? "yes (live send layer active)" : "no (DRY-RUN mode - drafts only, nothing sends)"}`);
    lines.push(`Daily cap:       ${c.dailyCap} actions/day`);
    lines.push(`Used today:      connections ${rate.usedToday("connections")}, messages ${rate.usedToday("messages")}`);
    lines.push(`Remaining:       connections ${rate.remaining("connections", c.dailyCap)}, messages ${rate.remaining("messages", c.dailyCap)}`);
    out(lines.join("\n"));
  },

  brief() {
    if (!fs.existsSync(cfg.BRIEF_PATH)) { out("No linkedin-brief.md yet. Build it with /linkedin-onboard in Claude Code."); return; }
    out(fs.readFileSync(cfg.BRIEF_PATH, "utf8"));
  },

  async engagers(positional) {
    const id = positional[0];
    if (!id) { out("Usage: li engagers <postUrlOrId>"); return; }
    if (!provider.isConnected()) {
      out(`DRY RUN - not connected. Would pull reactions + comments for post "${id}".`);
      out("Connect a provider with `li connect`, or paste the engager list into /linkedin-engager-analytics instead.");
      return;
    }
    const r = await provider.call("postEngagers", { params: { id } });
    out(r);
  },

  async find(flags) {
    const q = { title: flags.title || "", seniority: flags.seniority || "", location: flags.geo || flags.location || "", limit: flags.limit || "25" };
    if (!provider.isConnected()) {
      out(`DRY RUN - not connected. Would search people: ${JSON.stringify(q)}.`);
      out("Connect a provider with `li connect`, or hand the criteria to /linkedin-outreach with a pasted list.");
      return;
    }
    const r = await provider.call("searchPeople", { query: q });
    out(r);
  },

  async signals(positional) {
    const id = positional[0];
    if (!id) { out("Usage: li signals <profileUrlOrId>"); return; }
    if (!provider.isConnected()) {
      out(`DRY RUN - not connected. Would pull profile + recent activity for "${id}" to build a signal stack.`);
      return;
    }
    const r = await provider.call("getProfile", { params: { id } });
    out(r);
  },

  warmList(flags) {
    const inFile = flags.in;
    if (!inFile) { out("Usage: li warm-list --in <people.csv|people.json>  (one person per row/record)"); return; }
    let rows = [];
    const raw = fs.readFileSync(inFile, "utf8");
    if (inFile.endsWith(".json")) rows = JSON.parse(raw);
    else rows = raw.trim().split(/\r?\n/).slice(1).map((l) => { const [name, title, company] = l.split(","); return { name, title, company }; });
    out(`Loaded ${rows.length} targets. Score + rank them against your ICP with /linkedin-warm-list-builder, then warm the top ones with /linkedin-engage-plan.`);
    rows.slice(0, 20).forEach((r, i) => out(`${String(i + 1).padStart(2)}. ${r.name || "?"} - ${r.title || "?"} @ ${r.company || "?"}`));
  },

  queue(positional, flags) {
    const kind = positional[0]; // connection | message
    const ob = loadOutbox();
    if (kind === "connection") {
      if (!flags.to || !flags.note) { out('Usage: li queue connection --to <id> --note "<under 200 chars>"'); return; }
      const note = String(flags.note);
      if (note.length > 200) { out(`Note is ${note.length} chars - connection notes must be under 200. Trim it.`); return; }
      ob.connections.push({ to: String(flags.to), note, status: "queued" });
      saveOutbox(ob);
      out(`Queued connection to ${flags.to} (${note.length} chars). ${ob.connections.filter(c => c.status === "queued").length} connections queued.`);
    } else if (kind === "message") {
      if (!flags.to || !flags.text) { out('Usage: li queue message --to <id> --text "<dm text>"'); return; }
      ob.messages.push({ to: String(flags.to), text: String(flags.text), status: "queued" });
      saveOutbox(ob);
      out(`Queued message to ${flags.to}. ${ob.messages.filter(m => m.status === "queued").length} messages queued.`);
    } else out("Usage: li queue connection|message ...");
  },

  async sendConnections(flags) {
    await sendQueue("connections", "sendInvitation", flags, (item) => ({ provider_id: item.to, message: item.note }));
  },

  async sendMessages(flags) {
    await sendQueue("messages", "sendMessage", flags, (item) => ({ attendees_ids: [item.to], text: item.text }));
  },

  async inbox() {
    if (!provider.isConnected()) { out("DRY RUN - not connected. Would pull your recent inbound conversations. Paste replies into /linkedin-reply-triager instead."); return; }
    const r = await provider.call("listChats", { query: { limit: "25" } });
    out(r);
  },

  triage(positional, flags) {
    // Local heuristic router. The smart version is /linkedin-reply-triager; this is the no-LLM fallback.
    const text = flags.text || positional.join(" ");
    if (!text) { out('Usage: li triage --text "<the reply>"   (or pipe it in)'); return; }
    const t = text.toLowerCase();
    let cls = "WARM", route = "/linkedin-followup-adapter";
    if (/\b(call|book|calendar|demo|interested|send it|yes|sure|let's|lets)\b/.test(t)) { cls = "HOT"; route = "/linkedin-booking-closer or /linkedin-sell-by-chat"; }
    else if (/\b(not interested|no thanks|stop|unsubscribe|fuck off|remove me)\b/.test(t)) { cls = "HOSTILE"; route = "stop the sequence"; }
    else if (/\b(but|too expensive|no budget|already have|not now|busy|why|how much|cost)\b/.test(t)) { cls = "OBJECTION"; route = "/linkedin-objection-handler"; }
    else if (/\b(wrong person|not me|speak to|reach out to|colleague)\b/.test(t)) { cls = "WRONG-PERSON"; route = "ask for the right contact"; }
    out(`Heuristic class: ${cls}  ->  ${route}`);
    out("For a real read of intent and the drafted next message, run /linkedin-reply-triager in Claude Code.");
  },

  tracker() {
    const tr = cfg.readJson(cfg.TRACKER_PATH, { people: [] });
    if (!tr.people.length) { out("No one in the tracker yet. Build it with /linkedin-warm-tracker (it writes .linkedin-engine/tracker.json)."); return; }
    const today = cfg.today();
    const due = tr.people.filter(p => p.due && p.due <= today);
    out(`${tr.people.length} people tracked - ${due.length} due today.\n`);
    tr.people.slice().sort((a, b) => String(a.due).localeCompare(String(b.due)))
      .forEach(p => out(`${p.due || "----------"}  [${p.stage || "?"}]  ${p.name || p.id}  ->  ${p.nextAction || "set next action"}`));
  },

  budget(flags) {
    const c = cfg.getConfig();
    if (flags.set) { cfg.saveConfig({ dailyCap: Number(flags.set) }); out(`Daily cap set to ${Number(flags.set)}. Keep it low on new accounts.`); return; }
    out(`Daily cap: ${c.dailyCap}`);
    out(`Used today: connections ${rate.usedToday("connections")}, messages ${rate.usedToday("messages")}`);
    out(`Remaining:  connections ${rate.remaining("connections", c.dailyCap)}, messages ${rate.remaining("messages", c.dailyCap)}`);
  },

  log() { if (fs.existsSync(cfg.LOG_PATH)) out(fs.readFileSync(cfg.LOG_PATH, "utf8").trim()); else out("No activity logged yet."); },
};

// ---- shared send routine (the guardrail lives here) -----------------------
async function sendQueue(kind, pathKey, flags, toBody) {
  const c = cfg.getConfig();
  const ob = loadOutbox();
  const queued = ob[kind].filter((x) => x.status === "queued");
  if (!queued.length) { out(`Nothing queued in ${kind}. Queue items first (the skills draft them, then \`li queue ...\`).`); return; }

  const live = Boolean(flags.send);
  const budget = rate.remaining(kind, c.dailyCap);

  if (!c.connected) {
    out(`DRY RUN - not connected. ${queued.length} ${kind} ready. Connect a provider with \`li connect\` to send for real.`);
    queued.slice(0, budget).forEach((x) => out(`  -> ${x.to}: ${(x.note || x.text || "").slice(0, 80)}`));
    return;
  }
  if (!live) {
    out(`DRY RUN (no --send). ${queued.length} queued, ${budget} left in today's cap of ${c.dailyCap}. Re-run with --send to actually send.`);
    queued.slice(0, budget).forEach((x) => out(`  -> ${x.to}: ${(x.note || x.text || "").slice(0, 80)}`));
    return;
  }
  if (budget <= 0) { out(`Daily cap reached for ${kind} (${c.dailyCap}/day). This is the ban guardrail. Try again tomorrow.`); return; }

  const batch = queued.slice(0, budget);
  let sent = 0;
  for (const item of batch) {
    try {
      await provider.call(pathKey, { method: "POST", body: toBody(item) });
      item.status = "sent";
      rate.record(kind, 1);
      logActivity(`SENT ${kind} to ${item.to}`);
      sent++;
    } catch (e) {
      item.status = "error";
      item.error = String(e.message || e);
      logActivity(`ERROR ${kind} to ${item.to}: ${item.error}`);
      out(`  ! failed ${item.to}: ${item.error}`);
    }
  }
  saveOutbox(ob);
  out(`Sent ${sent}/${batch.length} ${kind}. ${rate.remaining(kind, c.dailyCap)} left in today's cap.`);
  if (queued.length > batch.length) out(`${queued.length - batch.length} held back by the daily cap - they stay queued for tomorrow.`);
}

// ---- dispatch -------------------------------------------------------------
const HELP = `li - Styfinity LinkedIn Engine CLI (v${VERSION})

Setup
  li init                 Scaffold linkedin-brief.md + .linkedin-engine/config.json
  li connect --dsn .. --api-key .. --account ..   Wire your own LinkedIn API provider
  li doctor               Check Node, connection, brief, and today's send budget
  li brief                Print your loaded brief

Pull (needs a connected provider; dry-runs otherwise)
  li engagers <post>      Who liked + commented on a post
  li find --title .. --seniority .. --geo .. --limit ..   Find decision-makers
  li signals <profile>    Pull the signal stack for a target
  li inbox                Recent inbound conversations

Build + queue
  li warm-list --in people.csv     List + count a warming target file
  li queue connection --to <id> --note "<under 200 chars>"
  li queue message --to <id> --text "<dm>"

Send (draft-first, dry-run unless --send, hard-capped at the daily limit)
  li send-connections [--send]     Send queued connection requests (cap/day)
  li send-messages [--send]        Send queued DMs (cap/day)

Track + diagnose
  li triage --text "<reply>"       Heuristic inbound router (no-LLM fallback)
  li tracker                       Next action + due date per person
  li budget [--set N]              Today's usage / remaining; change the daily cap
  li log                           Activity log
  li version

The skills draft. You approve. Nothing sends without a connected provider, --send, and
budget left in the cap. No scraping. Honest by design.`;

async function main() {
  const argv = process.argv.slice(2);
  const cmd = (argv[0] || "help").toLowerCase();
  const { positional, flags } = parseArgs(argv.slice(1));
  const map = {
    "init": "init", "connect": "connect", "doctor": "doctor", "brief": "brief",
    "engagers": "engagers", "find": "find", "signals": "signals", "inbox": "inbox",
    "warm-list": "warmList", "queue": "queue",
    "send-connections": "sendConnections", "send-messages": "sendMessages",
    "triage": "triage", "tracker": "tracker", "budget": "budget", "log": "log",
    "version": "version", "--version": "version", "-v": "version", "help": "help", "--help": "help", "-h": "help",
  };
  const fn = map[cmd];
  if (!fn || typeof commands[fn] !== "function") { out(`Unknown command: ${cmd}\n`); out(HELP); process.exit(1); }
  try { await commands[fn](positional, flags); }
  catch (e) { out(`Error: ${String(e && e.message || e)}`); process.exit(1); }
}
main();
