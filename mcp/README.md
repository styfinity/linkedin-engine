# The MCP layer (optional, opt-in)

The 29 skills work with zero setup. They draft posts, notes, DMs, comments, sequences, and triage off pasted data. That is the whole engine for most people, and it never touches your LinkedIn account.

The MCP layer is what turns drafts into a live loop. When you connect a LinkedIn MCP server with **your own** account, the skills can pull live data (who engaged a post, a target's signals, your inbox) and the CLI can send the actions you approve. Nothing here scrapes the public web behind your back, and nothing sends without your say-so.

## The 13 tools the skills use

A skill calls these by name when a server is connected. If no server is connected, the skill falls back to "paste the data in" mode and tells you so.

| # | Tool | What it returns / does |
|---|------|------------------------|
| 1 | `li_search_people` | Find people by title, seniority, keywords, location |
| 2 | `li_get_profile` | Full profile detail for one person |
| 3 | `li_get_company` | Company detail and signals (size, hiring, news) |
| 4 | `li_post_engagers` | Everyone who reacted to a given post |
| 5 | `li_post_comments` | Everyone who commented on a given post |
| 6 | `li_get_feed` | A person's recent posts (for warming + signals) |
| 7 | `li_search_posts` | Posts by keyword or author |
| 8 | `li_send_connection` | Send one connection request with a note |
| 9 | `li_send_message` | Send one direct message |
| 10 | `li_list_conversations` | Your recent inbound conversations (the inbox) |
| 11 | `li_get_conversation` | The full message thread for one conversation |
| 12 | `li_connection_status` | Pending / connected / not-connected for a person |
| 13 | `li_my_network` | Your first-degree connections |

Tools 8 and 9 (the two that send) are the only ones that change anything on LinkedIn. They run through the same daily cap the CLI enforces: 20 actions a day on a new account, by default. That cap is the single most important setting in this repo. Keep it low.

## How to connect one

You have two honest options. Both use **your own** LinkedIn account, not a botnet.

### Option A - a community LinkedIn MCP server (free)

There are good open-source LinkedIn MCP servers that run locally against your own session. A widely used one is `stickerdaniel/linkedin-mcp-server` (free, open source, supported by a LinkedIn API provider). Install it per its own README, then point Claude Code at it. See [`linkedin-engine.mcp.json`](./linkedin-engine.mcp.json) for the config block to drop into your Claude Code MCP settings.

### Option B - a LinkedIn API provider (paid, most reliable)

Providers like Unipile expose LinkedIn over a real API with your account connected once. This is the most stable route for sending at any volume. Set three values and you are live:

```bash
export UNIPILE_DSN="https://apiXXXX.unipile.com:XXXXX"
export UNIPILE_API_KEY="your-key"
export UNIPILE_ACCOUNT_ID="your-connected-account-id"
```

Then `li doctor` should show `Connected: yes`. The CLI's `send-connections` and `send-messages` now send for real (still draft-first, still `--send`-gated, still capped).

## The honest part

There is no magic LinkedIn growth and no compliant way to blast thousands of strangers. LinkedIn rate-limits and bans accounts that move too fast, and new accounts get flagged at far lower volumes than aged ones. That is exactly why the default cap is 20 a day and why this whole system is built warm-first: warm a target with content and genuine engagement so that by the time you message them, they already know your name. The skills make the warming and the writing fast. Staying inside the limits, and pointing the engine at the right people, is the operator's job.
