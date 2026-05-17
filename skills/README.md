# iVPSer Skills

Install one of the packaged skills from this repository:

```bash
npx skills add https://github.com/ivpser/skills --skill ivpser-readonly
npx skills add https://github.com/ivpser/skills --skill ivpser-manage
```

Configure the target site and API token before use:

```bash
export IVPSER_BASE_URL=https://cp.ivpser.com
export IVPSER_API_TOKEN=vpm_pat_xxx
export IVPSER_LANGUAGE=zh-CN
```

Use `ivpser-readonly` with a `read_only` token for account and server inspection. Use `ivpser-manage` only with a `read_write` token for server management and create-order operations.
