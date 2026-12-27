# iVPSer Skills

Agent-facing skills for iVPSer API token based workflows.

## Install

```bash
npx skills add https://github.com/ivpser/skills --skill ivpser-readonly
npx skills add https://github.com/ivpser/skills --skill ivpser-manage
```

## Configure

Create an API Token in the iVPSer profile page, then set it in the shell that runs the agent. It is the only required setting:

```bash
export IVPSER_API_TOKEN=vpm_pat_xxx
```

Use `ivpser-readonly` with a `read_only` token for account and server inspection. Use `ivpser-manage` with a `read_write` token only for authorized server management and creation actions.

See each skill's `SKILL.md` and `docs/` folder for supported commands.
