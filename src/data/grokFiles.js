"use strict";
// The Grok CLI's own credential file: $GROK_HOME/auth.json (default ~/.grok/auth.json).
const path = require("node:path");
const { readJson, writeJsonAtomic, backupFile } = require("./jsonFile");

function createGrokFiles({ home, grokHome, backupDir, now = Date.now }) {
  const credsPath = path.join(grokHome || path.join(home, ".grok"), "auth.json");

  return {
    credsPath,
    // A missing or corrupt credential file reads as "not signed in".
    readCreds() {
      try {
        return readJson(credsPath);
      } catch {
        return null;
      }
    },
    writeCreds: (data) => writeJsonAtomic(credsPath, data),
    backup: () => [backupFile(credsPath, path.join(backupDir, "grok"), now())],
  };
}

module.exports = { createGrokFiles };
