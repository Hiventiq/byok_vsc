# Changelog

## 0.5.1

- Grok now shows its usage: the weekly credit percent and when it resets (Grok has one window, so no session
  bar). The extension reads it from the same billing call the Grok CLI's own `/usage` uses
  (`cli-chat-proxy.grok.com`), with the saved login's access token. An expired or refused token is shown as
  "usage unavailable" and does not mark the login as signed out; the Grok CLI renews its own login.
- The usage poll now defaults to every 300 seconds (was 120); `hiventiqByok.pollSeconds` still sets it, minimum 60.
- Auto-switch still never moves to or from a Grok account.

## 0.5.0

- Grok: a third tool next to Claude and Codex. Sign in with `grok login`, then click `+` (Save Current
  Login); Grok gets its own status bar item and sidebar group once it has a login. The extension reads
  and writes the Grok CLI's own login file, `~/.grok/auth.json` (or `$GROK_HOME/auth.json`), backing it
  up before every switch, and keeps the saved logins in VS Code's SecretStorage like the others.
- A Grok sign-in that carries no email (one made through an X account) is named `grok-` and the first 8
  characters of its user id; the pencil renames it.
- Grok shows no usage, so its rows say "Usage unavailable" and auto-switch never moves to or from a Grok
  account. The extension makes no network call for Grok: the Grok CLI refreshes its own login.
- Saved Grok accounts are shared with the Hiventiq byok library (0.8.0 and later, provider `grok-cli`)
  through the same per-user folder as Claude and Codex.

## 0.4.2

- New extension icon: the gold honeycomb BYOK badge, transparent outside the ring.
- The Marketplace page gains a Spanish section ("Español") explaining what the extension does.
- No change to how the extension works.

## 0.4.1

- The status bar hover now matches the tree hover: the same usage bars for every account of
  that tool, the signed-in one dotted, instead of plain text. It follows the `richTooltip`
  setting (off gives the old text).
- macOS: `+` (Save Current Login) never found the Claude login and the Claude group stayed
  at "No accounts yet", because Claude Code on a Mac keeps its login in the login keychain
  (item `Claude Code-credentials`), not in `~/.claude/.credentials.json`. The Claude
  provider now reads that item, writes a switch back into it (secret passed on stdin and
  read back afterwards), and copies it into the backup folder before a switch; the file is
  used only when there is no keychain item. Save Current Login also names a tool whose
  login was not found instead of silently skipping it.
- README: a Questions section. Why an account can run out before auto-switch fires (the
  threshold is checked once per poll, so 97 leaves less than one poll of headroom; keep the
  default 90 or lower for scripts), why a running Claude or Codex session keeps the old login
  until it restarts, and why a switch can silently do nothing (no eligible account, cooldown,
  or a stale reading during a 429). Also corrects the auto-switch section, which named
  `warnAtPercent` as the threshold setting; it is `autoSwitch.thresholdPercent`.
- `push-to-github.ps1` now refuses a change that leaves `README.md` untouched unless
  `-ReadmeUnchanged "<why>"` attests the README was reviewed and needs nothing (hive
  REQ-ROOT-DOC-001). The release script passes the attestation itself, since it runs on a
  clean `main` the push already gated. README: the Releasing steps say so.

## 0.4.0

- Saved logins are shared with the Hiventiq byok library on the same machine (byok REQ-BYOK-SHR-001). Both tools keep every saved Claude and Codex login in one per-user folder (`%LOCALAPPDATA%\Hiventiq\byok\accounts`, owner-only; `~/.local/share/hiventiq/byok/accounts` elsewhere), so each shows every account, and only one of them refreshes a token at a time: this extension while VS Code is open (it writes a heartbeat on every poll), byok when it is not. A login saved or refreshed in one appears in the other without a new sign-in; removing a login in one removes it in the other. The usage reading is shared the same way: whichever tool fetched last writes it to the login's file, and the other shows it instead of calling (the usage endpoint rate-limits per access token, which both now share), so the sidebar no longer shows `HTTP 429` for an account byok just read. Settings: `hiventiqByok.shareWithByok` (default on) and `hiventiqByok.sharedAccountsDir`. Fixes the "Needs sign-in (HTTP 400)" rows that appeared when byok had refreshed the same login.
- Saved logins are renewed an hour before they expire (while VS Code is open), one refresh per account at a time; a rotated token is saved before use and never spent twice; a login the vendor rejects for good is not retried until you sign in again; a rejected token that still looked valid is refreshed once and retried before the row says "Needs sign-in".
- The "Needs sign-in" row now says why (for example `HTTP 400`).
- `hiventiqByok.pollSeconds` (default 120, minimum 60) now also sets how long a usage reading is reused, and a change applies without a reload.
- The sidebar and commands are named "Hiventiq BYOK".
- README: an Install section, a worked example of which account auto-switch picks (and why it returns to the first account once its window resets), a first-run note, and the byok coordination advice as a short callout.

## 0.3.0

- Choose how usage looks: the new "Choose Display Style" button (paint icon in the Claude Accounts title bar) offers Bars (default), Rings, Rings + badges, and a graphical Panel with gradient bars. The settings behind it are `hiventiqByok.view`, `usageStyle`, `richTooltip` and `labelBadges`.
- Hovering an account shows a picture of its usage windows (Markdown tooltip with an SVG).
- Bars are now rounded segments (`▰▱`) with a green, amber or red dot, instead of grey blocks.
- Claude accounts whose plan includes Fable show a Fable weekly bar; accounts without it show none.
- When an account has a short name, its email is no longer shown beside it.
- Codex usage: when both rate-limit windows fall in the same length class (both short or both long), both are now kept instead of the second overwriting the first. Same fix as the byok library's `usage_windows.py`.
- Internal: the HTTP clients share their result shapes (`src/core/httpResult.js`), removing duplicated code; comments now point to the matching code in the Hiventiq byok library so the two are kept in step. No behavior change.

## 0.2.2

- New icon: the Hive logo.
- Internal: push and release scripts (`scripts/`), and fixes from code analysis (CI installs with `--ignore-scripts`, background refreshes can no longer reject, small clean-ups). No behavior change.

## 0.2.1

- Two accounts that share one email (for example a personal and an organization login) are now kept as separate accounts, told apart by their organization/workspace id. Rows show the organization name next to the email, and the pencil still gives each a short name.
- Existing saved accounts are unchanged.

## 0.2.0

- Codex support: switch ChatGPT/Codex accounts (`~/.codex/auth.json`) with the same status bar, sidebar, usage bars and auto-switch as Claude.
- A second status bar item appears once a Codex login exists; the sidebar groups accounts by tool.
- `+` (Save Current Login) saves the live login of every tool that has one.
- Usage windows are read by length, so plans with only a weekly window show only that window.
- Saved Claude accounts and preferences carry over unchanged.

## 0.1.0

- Status bar item: the live Claude Code account and its 5h / weekly usage; click to switch.
- Sidebar: every saved account with usage bars and reset countdowns; rename and reorder in place.
- Optional auto-switch at a usage threshold, with cooldown and the sidebar order as fallback order.
- Backs up the Claude credential files before every switch; refreshes only saved (not live) tokens.
- Follows Anthropic's `Retry-After` on rate limits and shows the last good reading meanwhile.
