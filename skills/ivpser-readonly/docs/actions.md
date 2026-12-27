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

`catalog` returns one entry per brand (`linode`, `self`, `vultr`). To see what a location sells, take its list in `location_offer_map[<location id>]`: each number is a position in `offers`, and that offer's `plan_id` names an entry in `plans`. `lin_price` and `win_price` are `[monthly, daily]` in CNY.

## Results

The script exits with a non-zero code when the API refuses a request, and prints the API's `error` code to stderr. `server` returns an empty `data` object when the server does not exist or belongs to another account.
