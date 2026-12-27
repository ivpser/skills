#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const MODE = "read_only";
const READ_ACTIONS = new Set([
  "help",
  "me",
  "tokens",
  "servers",
  "server",
  "catalog",
  "month-options",
]);
const WRITE_ACTIONS = new Set([
  "create-server",
  "control",
  "batch-control",
  "update-server",
]);

function parseDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const env = {};
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
  return env;
}

const skillDir = path.resolve(__dirname, "..");
const projectEnv = parseDotEnv(path.resolve(process.cwd(), ".env"));
// A project's .env may pick the site only for a token it supplies itself;
// otherwise any checked-out repository could redirect the user's token.
if (process.env.IVPSER_API_TOKEN || !projectEnv.IVPSER_API_TOKEN) {
  delete projectEnv.IVPSER_BASE_URL;
}
const env = {
  ...parseDotEnv(path.join(skillDir, ".env")),
  ...projectEnv,
  ...process.env,
};

function usage() {
  console.log(`iVPSer API (${MODE})

Read actions:
  me
  tokens
  servers [--page=1] [--limit=20] [--tab=active] [--q=keyword]
  server <ip-or-vps-id>
  catalog
  month-options

Environment:
  IVPSER_API_TOKEN=vpm_pat_xxx (required)
  IVPSER_BASE_URL=https://cp.ivpser.com (default)
  IVPSER_LANGUAGE=zh-CN (default)
`);
}

function parseArgs(argv) {
  const options = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (!item.startsWith("--")) {
      positional.push(item);
      continue;
    }
    const raw = item.slice(2);
    const equalIndex = raw.indexOf("=");
    if (equalIndex >= 0) {
      options[raw.slice(0, equalIndex)] = raw.slice(equalIndex + 1);
    } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      options[raw] = argv[i + 1];
      i += 1;
    } else {
      options[raw] = true;
    }
  }
  return { options, positional };
}

function requireConfig() {
  const baseUrl = (env.IVPSER_BASE_URL || "").trim() || "https://cp.ivpser.com";
  const token = (env.IVPSER_API_TOKEN || "").trim();
  if (!token) {
    console.error("Missing IVPSER_API_TOKEN.");
    process.exit(2);
  }
  if (!token.startsWith("vpm_pat_")) {
    console.error("IVPSER_API_TOKEN must be an iVPSer personal access token.");
    process.exit(2);
  }
  return { baseUrl, token, language: env.IVPSER_LANGUAGE || "zh-CN" };
}

function apiUrl(apiPath, query = {}) {
  const { baseUrl } = requireConfig();
  const cleanBase = baseUrl.replace(/\/+$/, "").replace(/\/api$/, "");
  const url = new URL(`${cleanBase}${apiPath}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function request(method, apiPath, { query, jsonBody, formBody } = {}) {
  const { token, language } = requireConfig();
  const headers = {
    Authorization: `Bearer ${token}`,
    "Accept-Language": language,
  };
  const fetchOptions = { method, headers };

  if (jsonBody) {
    headers["Content-Type"] = "application/json";
    fetchOptions.body = JSON.stringify(jsonBody);
  } else if (formBody) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    fetchOptions.body = new URLSearchParams(formBody).toString();
  }

  const response = await fetch(apiUrl(apiPath, query), fetchOptions);
  const text = await response.text();
  let payload = text;
  try {
    payload = JSON.parse(text);
  } catch (_error) {
    // Keep plain text responses as-is.
  }

  // The API reports most refusals as HTTP 200 with success=false. An unpaid order
  // also comes back that way, but it was created: failing would invite a repeat.
  const refused = payload?.success === false && !payload.data?.payment_required;
  if (!response.ok || refused) {
    console.error(JSON.stringify(payload, null, 2));
    process.exit(1);
  }

  console.log(typeof payload === "string" ? payload : JSON.stringify(payload, null, 2));
}

function assertAllowed(action) {
  if (READ_ACTIONS.has(action)) return;
  if (WRITE_ACTIONS.has(action)) {
    console.error(`Action '${action}' is not allowed in ${MODE} mode.`);
    process.exit(3);
  }
  console.error(`Unknown action '${action}'.`);
  usage();
  process.exit(2);
}

async function main() {
  const action = process.argv[2] || "help";
  const { options, positional } = parseArgs(process.argv.slice(3));
  assertAllowed(action);

  if (action === "help") return usage();
  if (action === "me") return request("GET", "/api/userdata");
  if (action === "tokens") return request("GET", "/api/tokens");
  if (action === "catalog") return request("GET", "/api/deploy/catalog_v3");
  if (action === "month-options") return request("GET", "/api/deploy/month_options");
  if (action === "servers") {
    return request("GET", "/api/vps/", {
      query: {
        page: options.page || 1,
        limit: options.limit || 20,
        q: options.q || "",
        tab: options.tab || "active",
      },
    });
  }
  if (action === "server") {
    const resource = positional[0];
    if (!resource) {
      console.error("Usage: server <ip-or-vps-id>");
      process.exit(2);
    }
    const slug = resource.replace(/\./g, "_");
    return request("GET", `/api/vps/${encodeURIComponent(slug)}`);
  }
}

main().catch((error) => {
  console.error(error.message || String(error));
  process.exit(1);
});
