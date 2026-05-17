# Read-Only Actions

Run commands from the skill directory unless your agent resolves `${CLAUDE_SKILL_DIR}` automatically.

## Account

```bash
node scripts/ivpser-api.js me
node scripts/ivpser-api.js tokens
```

## Servers

```bash
node scripts/ivpser-api.js servers --page=1 --limit=20 --tab=active
node scripts/ivpser-api.js servers --q=keyword
node scripts/ivpser-api.js server 203.0.113.10
```

For server IP addresses, the script applies the same dot-to-underscore slug format used by the frontend.

## Deploy Reference Data

```bash
node scripts/ivpser-api.js catalog
node scripts/ivpser-api.js month-options
```

Use these only to inspect available regions, plans, operating systems, and billing month choices.
