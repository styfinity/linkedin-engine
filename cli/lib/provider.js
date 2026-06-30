"use strict";
/**
 * The optional send/read layer.
 *
 * The skills do the thinking (research, scoring, drafting, triage). This layer is the
 * hands: it pulls live data (engagers, profiles, inbox) and sends the actions you have
 * already approved. It talks to whatever LinkedIn API provider you connect with your OWN
 * account. The default shape targets Unipile (a LinkedIn API provider): set UNIPILE_DSN,
 * UNIPILE_API_KEY and UNIPILE_ACCOUNT_ID, or run `li connect`.
 *
 * If nothing is connected, every call is a DRY RUN: it prints exactly what it would have
 * done and changes nothing. That is the honest default. There is no scraping in this repo
 * and no auto-growth. You connect a provider, you stay inside LinkedIn's limits (the CLI
 * caps you at 20 actions a day for new accounts), and you approve every send.
 *
 * Endpoint paths follow Unipile's REST API and are overridable in config if your provider
 * differs. Always check your provider's current API docs before going live.
 */
const { getConfig } = require("./config");

const DEFAULT_PATHS = {
  searchPeople: "/api/v1/linkedin/search",
  getProfile: "/api/v1/users/{id}",
  getCompany: "/api/v1/linkedin/company/{id}",
  postEngagers: "/api/v1/posts/{id}/reactions",
  postComments: "/api/v1/posts/{id}/comments",
  sendInvitation: "/api/v1/users/invite",
  sendMessage: "/api/v1/chats",
  listChats: "/api/v1/chats",
  chatMessages: "/api/v1/chats/{id}/messages",
};

function isConnected() {
  return getConfig().connected;
}

async function call(pathKey, { params = {}, query = {}, method = "GET", body = null } = {}) {
  const cfg = getConfig();
  const tmpl = (cfg.paths && cfg.paths[pathKey]) || DEFAULT_PATHS[pathKey];
  let p = tmpl;
  for (const [k, v] of Object.entries(params)) p = p.replace(`{${k}}`, encodeURIComponent(v));
  const qs = new URLSearchParams(query).toString();
  const url = cfg.baseUrl.replace(/\/$/, "") + p + (qs ? `?${qs}` : "");

  if (!cfg.connected) {
    return { dryRun: true, wouldCall: { method, url, body } };
  }
  if (typeof fetch !== "function") {
    throw new Error("This Node version has no global fetch. Use Node 18+ to enable the live send layer.");
  }
  const res = await fetch(url, {
    method,
    headers: {
      "X-API-KEY": cfg.apiKey,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: body ? JSON.stringify(Object.assign({ account_id: cfg.accountId }, body)) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch (_) { json = { raw: text }; }
  if (!res.ok) throw new Error(`Provider ${res.status}: ${text.slice(0, 300)}`);
  return json;
}

module.exports = { isConnected, call, DEFAULT_PATHS };
