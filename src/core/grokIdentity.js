"use strict";
// Pure: the Grok CLI's ~/.grok/auth.json shape. Dicts in, values out.
// Mirrors the Hiventiq byok library (Python): grok_auth.py. Keep the two in step.
// The file holds one entry keyed "<issuer>::<uuid>" with `key` (the access token),
// `refresh_token`, `email` (absent for an X-linked sign-in), `user_id` and an ISO `expires_at`.
const { normalizeEmail } = require("./identity");

const EXPIRY_SKEW_MS = 60 * 1000;
const NAME_ID_CHARS = 8;
const MS_DIGITS = 3;

// The signed-in entry, or an empty object when the file holds none.
function entryOf(creds) {
  if (!creds || typeof creds !== "object") return {};
  for (const value of Object.values(creds)) {
    if (value && typeof value === "object" && (value.key || value.refresh_token)) return value;
  }
  return {};
}

const accessToken = (creds) => (typeof entryOf(creds).key === "string" ? entryOf(creds).key : "");
const refreshTokenOf = (creds) => (typeof entryOf(creds).refresh_token === "string" ? entryOf(creds).refresh_token : "");

// The email, or `grok-<first 8 characters of the user id>` for a sign-in that carries none.
function accountName(creds) {
  const entry = entryOf(creds);
  const email = normalizeEmail(entry.email);
  if (email) return email;
  return typeof entry.user_id === "string" && entry.user_id ? `grok-${entry.user_id.slice(0, NAME_ID_CHARS)}` : "";
}

const subscriptionOf = (creds) => (accessToken(creds) ? "Grok account" : "");

// When the access token dies (ms since epoch), or null when the file gives none. The file carries
// nanoseconds; only milliseconds are kept so every JavaScript engine reads it the same way.
function expiresAtOf(creds) {
  const raw = entryOf(creds).expires_at;
  if (typeof raw !== "string" || !raw) return null;
  const trimmed = raw.trim().replace(/\.(\d+)/, (_all, digits) => `.${digits.slice(0, MS_DIGITS).padEnd(MS_DIGITS, "0")}`);
  const ms = Date.parse(trimmed);
  return Number.isNaN(ms) ? null : ms;
}

function isExpired(creds, nowMs) {
  const exp = expiresAtOf(creds);
  return exp !== null && exp - EXPIRY_SKEW_MS <= nowMs;
}

module.exports = { accessToken, refreshTokenOf, accountName, subscriptionOf, expiresAtOf, isExpired };
