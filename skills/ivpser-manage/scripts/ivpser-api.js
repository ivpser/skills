#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const MODE = "read_write";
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

Write actions:
  update-server <ip> [--custom_label=name] [--auto_renew=true|false]
  control <method> <vps_id> [--months=1] [--planid=...] [--system=...]
  batch-control <method> <vps_id...> [--months=1]
  create-server --brand=... --dc=... --plan=... --month=1 --email=... --os-json='{...}' [--amount=1]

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

function optionBoolean(value) {
  if (value === true || value === "true" || value === "1") return true;
  if (value === false || value === "false" || value === "0") return false;
  return value;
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
  if (READ_ACTIONS.has(action) || WRITE_ACTIONS.has(action)) return;
  console.error(`Unknown action '${action}'.`);
  usage();
  process.exit(2);
}

function cleanObject(input) {
  return Object.fromEntries(
    Object.entries(input).filter(([_key, value]) => value !== undefined && value !== null && value !== "")
  );
}

function parseOs(options) {
  if (options["os-json"]) {
    try {
      return JSON.parse(options["os-json"]);
    } catch (_error) {
      console.error("--os-json must be valid JSON.");
      process.exit(2);
    }
  }
  if (options["os-id"]) {
    return {
      id: options["os-id"],
      desc: options["os-desc"] || options["os-id"],
      type: options["os-type"] || "linux",
    };
  }
  return undefined;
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
  if (action === "update-server") {
    const ip = positional[0];
    if (!ip) {
      console.error("Usage: update-server <ip> [--custom_label=name] [--auto_renew=true|false]");
      process.exit(2);
    }
    const formBody = cleanObject({
      custom_label: options.custom_label,
      auto_renew: options.auto_renew,
    });
    if (Object.keys(formBody).length === 0) {
      console.error("Nothing to update: pass --custom_label=name and/or --auto_renew=true|false.");
      process.exit(2);
    }
    const slug = ip.replace(/\./g, "_");
    return request("POST", `/api/vps/${encodeURIComponent(slug)}`, { formBody });
  }
  if (action === "control") {
    const method = positional[0];
    const vpsId = positional[1];
    if (!method || !vpsId) {
      console.error("Usage: control <method> <vps_id> [--months=1]");
      process.exit(2);
    }
    return request("POST", "/api/server/control", {
      formBody: cleanObject({
        ...options,
        method,
        vps_id: vpsId,
      }),
    });
  }
  if (action === "batch-control") {
    const method = positional[0];
    const ids = positional.slice(1);
    if (!method || ids.length === 0) {
      console.error("Usage: batch-control <method> <vps_id...> [--months=1]");
      process.exit(2);
    }
    return request("POST", "/api/server/batchcontrol", {
      jsonBody: cleanObject({
        ...options,
        method,
        vps_ids: ids,
      }),
    });
  }
  if (action === "create-server") {
    const required = ["brand", "dc", "plan", "month", "email"];
    const missing = required.filter((key) => !options[key]);
    const os = parseOs(options);
    if (!os) missing.push("os-json or os-id");
    if (missing.length > 0) {
      console.error(`Missing required option(s): ${missing.join(", ")}`);
      process.exit(2);
    }
    return request("POST", "/api/deploy", {
      jsonBody: cleanObject({
        mount: optionBoolean(options.mount),
        brand: options.brand,
        dc: options.dc,
        email: options.email,
        month: Number(options.month),
        need_unblock: optionBoolean(options.need_unblock),
        os,
        plan: options.plan,
        plan_type: options.plan_type,
        script: optionBoolean(options.script),
        amount: options.amount === undefined ? 1 : Number(options.amount),
        username: options.username,
        passwd: options.passwd,
        user_account_specify: options.user_account_specify,
        user_subaccount_specify: options.user_subaccount_specify,
      }),
    });
  }
}

main().catch((error) => {
  console.error(error.message || String(error));
  process.exit(1);
});
