---
name: ivpser-readonly
description: Read-only iVPSer API assistant for agent access using API tokens. Use when the user wants to inspect iVPSer account information, API token metadata, deploy catalog data, month options, server lists, or server details without changing server state. Requires an iVPSer personal access token with read_only permission.
---

# iVPSer Read-Only API

Use this skill to query iVPSer safely with a `read_only` API token. Do not perform write operations from this skill.

## Security

1. Use `Authorization: Bearer <token>` through `scripts/ivpser-api.js`.
2. Do not print, paste, or store the plaintext `vpm_pat_` token in chat, logs, command history, or generated files.
3. Prefer environment variables or a local ignored `.env` file for `IVPSER_API_TOKEN`, the only required setting.
4. Stop if the API returns `API_TOKEN_READ_ONLY` or `UNAUTHORIZED`; do not retry with session cookies or account passwords.

## First Use

Read `docs/setup.md` before making the first API call. Read `docs/actions.md` when selecting an action.

Answer in the user's language. When the user writes English, run the commands with `IVPSER_LANGUAGE=en-US`; some texts in the results stay Chinese, so translate them.

## Actions

| Action | Usage | Purpose |
| --- | --- | --- |
| `me` | `node scripts/ivpser-api.js me` | Show current user profile, balance, role, language, and real-name state |
| `servers` | `node scripts/ivpser-api.js servers --page=1 --limit=20 --tab=active` | List authorized servers |
| `server` | `node scripts/ivpser-api.js server <ip-or-vps-id>` | Show one server's detail |
| `catalog` | `node scripts/ivpser-api.js catalog` | Show deploy catalog options |
| `month-options` | `node scripts/ivpser-api.js month-options` | Show billing month options |
| `tokens` | `node scripts/ivpser-api.js tokens` | List current API token metadata |
| `help` | `node scripts/ivpser-api.js help` | Show local command help |

If the user asks to reboot, stop, renew, rebuild, update labels, create servers, pay, or otherwise change state, tell them this skill is intentionally read-only and that they need `ivpser-manage` with a `read_write` token.
