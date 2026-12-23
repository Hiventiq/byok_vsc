"use strict";
// HTTP only: the one billing endpoint the Grok CLI's own /usage reads (xAI documents none).
// The same call is made by the Hiventiq byok library (Python): grok_usage.py. If the endpoint or the
// response shape changes, change both. The CLI renews its own token, so a 401/403 is reported as a
// plain usage error (status 0): the stored login is not treated as dead and nothing is refreshed here.
const { parseGrokBilling } = require("../core/usageParse");
const grokIdentity = require("../core/grokIdentity");
const result = require("../core/httpResult");

const BILLING_URL = "https://cli-chat-proxy.grok.com/v1/billing?format=credits";
const TIMEOUT_MS = 15000;

function createGrokApi({ fetchImpl = fetch, now = Date.now } = {}) {
  return {
    async fetchUsage(creds) {
      const token = grokIdentity.accessToken(creds);
      if (!token) return result.usageMissingToken();
      if (grokIdentity.isExpired(creds, now())) return { usage_error: "sign-in token expired; run grok to renew it", status: 0 };
      try {
        const res = await fetchImpl(BILLING_URL, {
          headers: { Authorization: `Bearer ${token}`, "x-xai-token-auth": "xai-grok-cli", Accept: "application/json" },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (res.status === 401 || res.status === 403) {
          return { usage_error: `usage refused (${res.status}); run grok to renew the login`, status: 0 };
        }
        if (!res.ok) return result.usageHttpError(res.status, res.headers.get("retry-after"));
        const usage = parseGrokBilling(await res.json());
        return usage ? { usage, status: 200 } : { usage_error: "usage not reported", status: 0 };
      } catch {
        return result.usageNetworkError();
      }
    },
  };
}

module.exports = { createGrokApi };
