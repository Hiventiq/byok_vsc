"use strict";
// Grok CLI as an account provider: ~/.grok/auth.json, a Grok subscription login. The id matches the
// byok library's provider id (`grok-cli`) so the shared local account folder lines up.
// The CLI refreshes its own token, so this provider never refreshes a stored login itself; usage
// (the weekly credit window) comes from the same billing call the CLI's /usage makes.
const grokIdentity = require("../../core/grokIdentity");

const NO_REFRESH = Object.freeze({ error: "Grok refreshes its own login: run `grok login`", permanent: false });

function createGrokProvider({ files, api }) {
  return {
    id: "grok-cli",
    label: "Grok",
    keyPrefix: "grok:",
    loginHint: "Run `grok login` first.",
    reloadNote: "Restart any open Grok session to use the new login.",
    files,
    accessToken: grokIdentity.accessToken,
    subscriptionOf: grokIdentity.subscriptionOf,
    isExpired: grokIdentity.isExpired,
    expiresAtOf: grokIdentity.expiresAtOf,
    refreshTokenOf: grokIdentity.refreshTokenOf,

    liveIdentity: async (creds) => ({ email: grokIdentity.accountName(creds), snapshot: null }),
    discriminatorOf: () => "",
    detailOf: () => "",

    fetchUsage: (creds) => api.fetchUsage(creds),
    refresh: async () => ({ ...NO_REFRESH }),
    applyIdentity() {},
  };
}

module.exports = { createGrokProvider };
