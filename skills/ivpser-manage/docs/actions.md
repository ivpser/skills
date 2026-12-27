# Read-Write Actions

Run commands from the skill directory unless your agent resolves `${CLAUDE_SKILL_DIR}` automatically.

## Read Before Writing

```bash
node scripts/ivpser-api.js me
node scripts/ivpser-api.js servers --page=1 --limit=20
node scripts/ivpser-api.js server 203.0.113.10
node scripts/ivpser-api.js catalog
node scripts/ivpser-api.js month-options
```

`catalog` returns one entry per brand (`linode`, `self`, `vultr`). To see what a location sells, take its list in `location_offer_map[<location id>]`: each number is a position in `offers`, and that offer's `plan_id` names an entry in `plans`. `lin_price` and `win_price` are `[monthly, daily]` in CNY.

For `create-server`, `--brand` is the brand `id`, `--dc` a location `id`, `--plan` a `plan_id` offered there, and `--os-json` an entry of that brand's `os` list.

## Results

The script exits with a non-zero code when the API refuses a request, and prints the API's `error` code to stderr. `server` returns an empty `data` object when the server does not exist or belongs to another account.

`payment_required: true` is not a failure: an unpaid order was created. Report it and do not run the command again, because every run can create another order. No command of this skill pays an order; the user pays in the iVPSer console.

## Update Metadata

```bash
node scripts/ivpser-api.js update-server 203.0.113.10 --custom_label=prod-api
node scripts/ivpser-api.js update-server 203.0.113.10 --auto_renew=false
```

With auto-renew on, iVPSer renews the server for one month from the account balance when it is about to expire, without asking again. New servers start with auto-renew on. Confirm with the user before turning it on.

## Control One Server

```bash
node scripts/ivpser-api.js control reboot vps-123
node scripts/ivpser-api.js control stop vps-123
node scripts/ivpser-api.js control renewal vps-123 --months=1
```

Other `method` values and the options they need:

- Read: `listprice`, `listos`, `listupgradeplan`, `listlocations`, `calcbalance`. They still need a `read_write` token.
- `boot`, `resetpassword`
- `destroy`: deletes the server and its data; the unused prepaid amount, if any, is refunded to the account balance. Run `calcbalance` first and show the user the result. If the API asks for confirmation, repeat with `--confirm_current_period_forfeit=true` or `--frequency_fee_cents=<fee_cents from the answer>` only after the user agrees.
- `rebuild --system=<value from listos>`: erases the server at once while free reinstalls remain (5 per month); after that it creates an order or is refused.
- `upgrade --planid=<value from listupgradeplan>`
- `changelocation --location_id=<value from listlocations>`, `clone`, `changenewone --system=<value from listos>`
- `deletedrestore --restore_image_id=<id>`: list restorable servers and their image IDs with `servers --tab=deleted_restore`.

Confirm destructive or chargeable methods before calling them.

## Batch Control

```bash
node scripts/ivpser-api.js batch-control renewal vps-123 vps-456 --months=1
```

Batch methods are `get_price`, `renewal`, `reboot`, and `stop`. If any server fails the checks, none is changed.

## Create Server

```bash
node scripts/ivpser-api.js create-server \
  --brand=linode \
  --dc=us-east \
  --plan=g6-nanode-1 \
  --month=1 \
  --email=user@example.com \
  --os-json='{"id":"linode/debian12","desc":"Debian 12","type":"debian"}'
```

`--amount` (1 to 5) defaults to 1. Create requests may require real-name authentication and payment completion. Report the returned order/payment payload without assuming provisioning has completed.
