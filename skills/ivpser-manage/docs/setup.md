# Setup

Set your API token in the shell running the agent, or in a local `.env` file that is not committed:

```bash
export IVPSER_API_TOKEN=vpm_pat_xxx
```

Optional settings:

- `IVPSER_BASE_URL`: the site to call, by default `https://cp.ivpser.com`. It may be the site root or the `/api` root. In the `.env` file of the current folder it counts only when that file also supplies the token in use.
- `IVPSER_LANGUAGE`: `zh-CN` (default) or `en-US`.

The token must be created from the website profile page under `API Token`. For this skill, create it with `read_write` permission. A `read_only` token should fail write operations with `API_TOKEN_READ_ONLY`.

All requests use:

```text
Authorization: Bearer <IVPSER_API_TOKEN>
Accept-Language: <IVPSER_LANGUAGE or zh-CN>
```

Do not use browser session cookies as a fallback. A failed Bearer token should be treated as an authentication failure.
