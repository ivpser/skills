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

## Update Metadata

```bash
node scripts/ivpser-api.js update-server 203.0.113.10 --custom_label=prod-api
node scripts/ivpser-api.js update-server 203.0.113.10 --auto_renew=false
```

## Control One Server

```bash
node scripts/ivpser-api.js control reboot vps-123
node scripts/ivpser-api.js control stop vps-123
node scripts/ivpser-api.js control renewal vps-123 --months=1
```

The backend accepts the same `method` values as `/api/server/control`, including renewal, rebuild, change, clone, destroy, and deleted-restore flows. Confirm destructive or chargeable methods before calling them.

## Batch Control

```bash
node scripts/ivpser-api.js batch-control renewal vps-123 vps-456 --months=1
```

## Create Server

```bash
node scripts/ivpser-api.js create-server \
  --brand=linode \
  --dc=us-east \
  --plan=g6-nanode-1 \
  --month=1 \
  --email=user@example.com \
  --os-json='{"id":"linode/debian12","desc":"Debian 12","type":"linux"}'
```

Create requests may require real-name authentication and payment completion. Report the returned order/payment payload without assuming provisioning has completed.
