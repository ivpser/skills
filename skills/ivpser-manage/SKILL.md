---
name: ivpser-manage
description: Read-write iVPSer API assistant for agent server operations using API tokens. Use when the user asks an agent to create iVPSer servers, inspect deploy catalogs, list or inspect servers, update labels or auto-renew settings, reboot, stop, renew, rebuild, restore, or run batch server management through the website API. Requires an iVPSer personal access token with read_write permission.
---

# iVPSer Manage API

Use this skill for authorized iVPSer server management with a `read_write` API token. Confirm destructive or chargeable actions with the user unless they explicitly requested the exact operation.

## Security

1. Use `Authorization: Bearer <token>` through `scripts/ivpser-api.js`.
2. Do not print, paste, or store the plaintext `vpm_pat_` token in chat, logs, command history, or generated files.
3. Prefer environment variables or a local ignored `.env` file for `IVPSER_API_TOKEN`, the only required setting.
4. Stop if the API returns `UNAUTHORIZED`, `API_TOKEN_READ_ONLY`, or a payment/real-name error. Do not retry with cookies or account passwords.
5. Treat create, renewal, rebuild, restore, destroy, and turning on auto-renew as state-changing operations. Do not call the API's payment endpoints directly: a `read_write` token can pay orders from the account balance.

## First Use

Read `docs/setup.md` before making the first API call. Read `docs/actions.md` before selecting an operation.

Answer in the user's language. When the user writes English, run the commands with `IVPSER_LANGUAGE=en-US`; some texts in the results stay Chinese, so translate them.

## Actions

| Action | Usage | Purpose |
| --- | --- | --- |
| `me` | `node scripts/ivpser-api.js me` | Show current user profile |
| `servers` | `node scripts/ivpser-api.js servers --page=1 --limit=20 --tab=active` | List authorized servers |
| `server` | `node scripts/ivpser-api.js server <ip-or-vps-id>` | Show one server's detail |
| `catalog` | `node scripts/ivpser-api.js catalog` | Show deploy catalog options |
| `month-options` | `node scripts/ivpser-api.js month-options` | Show billing month options |
| `tokens` | `node scripts/ivpser-api.js tokens` | List current API token metadata |
| `update-server` | `node scripts/ivpser-api.js update-server <ip> --custom_label=name --auto_renew=true` | Update server metadata |
| `control` | `node scripts/ivpser-api.js control <method> <vps_id> [--months=1]` | Run one server-control operation |
| `batch-control` | `node scripts/ivpser-api.js batch-control <method> <vps_id...> [--months=1]` | Run a batch server-control operation |
| `create-server` | `node scripts/ivpser-api.js create-server --brand=linode --dc=... --plan=... --month=1 --email=user@example.com --os-json='{"id":"...","desc":"...","type":"..."}'` | Submit a server create order |
| `help` | `node scripts/ivpser-api.js help` | Show local command help |

Use `read_only` tokens with `ivpser-readonly` for inspection-only workflows.
