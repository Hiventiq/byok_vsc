"use strict";
// Composition: one account service per provider, each with its own vault namespace.
// Claude keeps the original vault names so accounts saved before Codex existed still load.
const { execFileSync } = require("node:child_process");
const { createClaudeFiles } = require("../data/claudeFiles");
const { createClaudeKeychain } = require("../data/claudeKeychain");
const { createCodexFiles } = require("../data/codexFiles");
const { createGrokFiles } = require("../data/grokFiles");
const { createAnthropicApi } = require("../data/anthropicApi");
const { createGrokApi } = require("../data/grokApi");
const { createOpenaiApi } = require("../data/openaiApi");
const { createVault } = require("../data/vault");
const { createAccountService } = require("./accountService");
const { createClaudeProvider } = require("./providers/claudeProvider");
const { createCodexProvider } = require("./providers/codexProvider");
const { createGrokProvider } = require("./providers/grokProvider");

function buildServices({ home, codexHome, grokHome, backupDir, secrets, state, usageTtlMs, shared = null, platform = "", user = "" }) {
  const claude = createClaudeProvider({
    files: createClaudeFiles({ home, backupDir, keychain: createClaudeKeychain({ platform, user, execFile: execFileSync }) }),
    api: createAnthropicApi(),
  });
  const codex = createCodexProvider({
    files: createCodexFiles({ home, codexHome, backupDir }),
    api: createOpenaiApi(),
  });
  const grok = createGrokProvider({ files: createGrokFiles({ home, grokHome, backupDir }), api: createGrokApi() });
  return [
    { alwaysShow: true, service: createAccountService({ provider: claude, usageTtlMs, shared, vault: createVault({ secrets, state }) }) },
    {
      alwaysShow: false,
      service: createAccountService({
        provider: codex,
        usageTtlMs,
        shared,
        vault: createVault({
          secrets, state, indexKey: "hiventiqByok.codex.accounts", secretPrefix: "hiventiqByok.codex.account.",
        }),
      }),
    },
    {
      alwaysShow: false,
      service: createAccountService({
        provider: grok,
        usageTtlMs,
        shared,
        vault: createVault({
          secrets, state, indexKey: "hiventiqByok.grok.accounts", secretPrefix: "hiventiqByok.grok.account.",
        }),
      }),
    },
  ];
}

module.exports = { buildServices };
