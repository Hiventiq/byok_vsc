"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const grokIdentity = require("../src/core/grokIdentity");
const labels = require("../src/core/labels");
const { createGrokFiles } = require("../src/data/grokFiles");
const { createVault } = require("../src/data/vault");
const { createAccountService } = require("../src/services/accountService");
const { createGrokApi } = require("../src/data/grokApi");
const { createGrokProvider } = require("../src/services/providers/grokProvider");

const NOW = Date.parse("2026-12-22T12:00:00Z");

// A login in the Grok CLI's real shape, with fake tokens. `email` null = an X-linked sign-in.
const creds = (email, { userId = "cf5a8e00-1111-2222-3333-444444444444", expires = "2026-12-23T03:58:30.259283600Z" } = {}) => ({
  [`https://auth.x.ai::${userId}`]: {
    key: `access-${userId}`, refresh_token: `refresh-${userId}`, email, user_id: userId, expires_at: expires, auth_mode: "oidc",
  },
});

function memento() {
  const map = new Map();
  return { get: (k, d) => (map.has(k) ? map.get(k) : d), update: async (k, v) => void map.set(k, v) };
}
function secrets() {
  const map = new Map();
  return { get: async (k) => map.get(k), store: async (k, v) => void map.set(k, v), delete: async (k) => void map.delete(k) };
}

const BILLING = { config: { creditUsagePercent: 12.5, currentPeriod: { type: "USAGE_PERIOD_TYPE_WEEKLY", start: "s", end: "2026-12-29T03:51:51.909+00:00" } } };
const reply = (status, body) => async () => ({ ok: status === 200, status, headers: { get: () => null }, json: async () => body });

function setup(fetchImpl = reply(200, BILLING)) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "hbx-grok-"));
  const files = createGrokFiles({ home, backupDir: path.join(home, "bk"), now: () => NOW });
  const vault = createVault({ secrets: secrets(), state: memento(), indexKey: "grok.index", secretPrefix: "grok." });
  const service = createAccountService({ provider: createGrokProvider({ files, api: createGrokApi({ fetchImpl, now: () => NOW }) }), vault, now: () => NOW });
  return { home, files, vault, service, login: (email, opts) => files.writeCreds(creds(email, opts)) };
}

test("grokIdentity: email, no-email fallback name, plan, expiry in ms, tokens", () => {
  const c = creds(" Me@X.com ");
  assert.strictEqual(grokIdentity.accountName(c), "me@x.com");
  assert.strictEqual(grokIdentity.accountName(creds(null)), "grok-cf5a8e00");
  assert.strictEqual(grokIdentity.subscriptionOf(c), "Grok account");
  assert.strictEqual(grokIdentity.expiresAtOf(c), Date.parse("2026-12-23T03:58:30.259Z"));
  assert.strictEqual(grokIdentity.isExpired(c, NOW), false);
  assert.strictEqual(grokIdentity.isExpired(c, Date.parse("2026-12-23T03:58:00Z")), true); // inside the skew
  assert.ok(grokIdentity.accessToken(c) && grokIdentity.refreshTokenOf(c));
  for (const empty of [null, {}, { x: "y" }]) {
    assert.strictEqual(grokIdentity.accessToken(empty), "");
    assert.strictEqual(grokIdentity.accountName(empty), "");
  }
});

test("grok service: save, list shows the account with its weekly usage, switch writes auth.json", async () => {
  const { home, files, vault, service, login } = setup();
  login("b@x.com", { userId: "bbbbbbbb-0000" });
  await service.saveCurrent();
  login("a@x.com", { userId: "aaaaaaaa-0000" }); // live is A, unsaved
  const rows = await service.list();
  const live = rows.find((r) => r.email === "a@x.com");
  assert.deepStrictEqual([live.provider, live.key, live.active, live.stored, live.subscription], ["grok-cli", "grok:a@x.com", true, false, "Grok account"]);
  assert.strictEqual(live.weekly_pct, 12.5);
  assert.strictEqual(live.session_pct, null);
  assert.strictEqual(live.needs_reauth, false);
  assert.deepStrictEqual(await service.switchTo("b@x.com"), { changed: true });
  assert.strictEqual(grokIdentity.accountName(files.readCreds()), "b@x.com");
  assert.ok(await vault.get("a@x.com"));
  assert.ok(fs.readdirSync(path.join(home, "bk", "grok")).length >= 1);
});

test("grok service: no login is reported, and the labels name `grok login`", async () => {
  const { service } = setup();
  await assert.rejects(service.saveCurrent(), (err) => err.code === "no_login" && /grok login/.test(err.message));
  const provider = { id: "grok-cli", label: "Grok" };
  assert.match(labels.statusText(null, provider), /Grok: no login/);
  assert.match(labels.tooltipText([], NOW, provider), /grok login/);
});

test("grok usage: an unreported percent at week start is 0, a refusal or bad reply is an error and never a dead login", async () => {
  const start = { config: { currentPeriod: BILLING.config.currentPeriod } };
  assert.strictEqual((await createGrokApi({ fetchImpl: reply(200, start), now: () => NOW }).fetchUsage(creds("a@x.com"))).usage.weekly_pct, 0);
  for (const [status, body] of [[401, {}], [403, {}], [200, { config: {} }], [200, []]]) {
    const got = await createGrokApi({ fetchImpl: reply(status, body), now: () => NOW }).fetchUsage(creds("a@x.com"));
    assert.ok(got.usage_error);
    assert.strictEqual(got.status, 0);
  }
  const sent = [];
  await createGrokApi({ fetchImpl: async (url, o) => (sent.push(o.headers["x-xai-token-auth"]), reply(200, BILLING)()), now: () => NOW }).fetchUsage(creds("a@x.com"));
  assert.deepStrictEqual(sent, ["xai-grok-cli"]);
  const expired = creds("a@x.com", { expires: "2020-01-01T00:00:00Z" });
  assert.match((await createGrokApi({ fetchImpl: () => assert.fail("no call"), now: () => NOW }).fetchUsage(expired)).usage_error, /expired/);
});
