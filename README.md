# BYOK

By Hiventiq. Switch between your Claude Code, Codex and Grok accounts from VS Code.
Standalone: one extension, no service, no Python, no database.

> **Unofficial.** Not affiliated with, endorsed by, or sponsored by Anthropic,
> OpenAI or xAI. "Claude" is a trademark of Anthropic; "Codex" and "ChatGPT" are
> trademarks of OpenAI; "Grok" is a trademark of xAI. This extension reads and writes the
> Claude Code, Codex and Grok CLIs' own login files on your machine and calls the same unofficial usage
> endpoints those tools use; those can change without notice. Check each vendor's
> terms for your plan before switching accounts. Your logins never leave your
> machine: they are stored in VS Code's SecretStorage.

- **Status bar**: the live account and its usage, one item per
  tool (Claude; Codex and Grok appear once you have a login for them). Click it to switch.
  It tints amber near your limit and red when a login is dead.
- **Sidebar** ("Hiventiq BYOK" in the Explorer): every account with usage bars
  and reset countdowns, grouped by tool once you use more than one. Grok shows its weekly
  credit usage (one window, no session bar); auto-switch never moves to or from a Grok account.
- **Auto-switch** (off by default): move to the first saved account of the same
  tool, in your sidebar order, that has room when the active one hits a
  threshold, with a cooldown. See "Which account auto-switch picks" below.

## Español

**BYOK** (de Hiventiq) te permite cambiar entre tus cuentas de Claude Code, Codex y Grok sin salir de
VS Code. Es una sola extensión: no necesita ningún servicio, ni Python, ni base de datos.

- **Barra de estado**: muestra la cuenta activa y su uso actual, un elemento por herramienta
  (Claude; Codex y Grok aparecen cuando tienes una sesión de cada uno). Haz clic para cambiar de cuenta.
  Grok no muestra uso, y el cambio automático nunca mueve una cuenta de Grok.
  Se vuelve ámbar cerca del límite y roja cuando una sesión ya no es válida.
- **Barra lateral** ("Hiventiq BYOK" en el Explorador): todas tus cuentas con barras de uso y
  cuentas regresivas hasta el reinicio, agrupadas por herramienta si usas las dos.
- **Cambio automático** (desactivado por defecto): cuando la cuenta activa alcanza un umbral
  de uso, la extensión pasa a la primera cuenta guardada de la misma herramienta, en el orden de
  tu barra lateral, que todavía tenga margen. Hay un tiempo de espera entre cambios.
- **Nombres y orden**: con el lápiz le pones un nombre corto a cada cuenta, y con las flechas
  eliges el orden en que el cambio automático las prueba.

Cómo funciona: la extensión lee y escribe los archivos de inicio de sesión que las propias CLI de
Claude Code, Codex y Grok guardan en tu equipo, y consulta los mismos puntos de uso que esas
herramientas. Tus sesiones nunca salen de tu equipo: se guardan en el SecretStorage de VS Code.

> **No oficial.** No está afiliada, respaldada ni patrocinada por Anthropic, OpenAI ni xAI.
> "Claude" es una marca de Anthropic; "Codex" y "ChatGPT" son marcas de OpenAI; "Grok" es una marca de xAI. Los puntos de
> uso que consulta no son oficiales y pueden cambiar sin aviso. Revisa los términos de cada
> proveedor para tu plan antes de cambiar de cuenta.

## Display style

The paint icon in the Hiventiq BYOK title bar (**Choose Display Style**) picks how
usage is drawn:

- **Bars** (default): text bars (`▰▱`) with a green, amber or red dot.
- **Rings**: a ring icon per row that fills to the percent.
- **Rings + badges**: rings plus a coloured percent badge on each account.
- **Panel**: graphical cards with gradient bars, replacing the tree.

Hovering an account, or the status bar item, shows a picture of its usage windows (the status bar hover lists every account of that tool, the signed-in one dotted). The choice is stored in the
`hiventiqByok.view`, `usageStyle`, `richTooltip` and `labelBadges` settings, which you can
also set by hand. A Claude account whose plan includes Fable also shows a **Fable** weekly
bar; accounts without it show none.

## Names and fallback order

Managed in the sidebar, no JSON. On each account row: the pencil sets a short
name (shown instead of the email, which is then hidden), and the up/down arrows set the order
auto-switch tries accounts (top first). Right-click a row for the same actions.

### Which account auto-switch picks

When the active account's worst usage window reaches the threshold
(`hiventiqByok.autoSwitch.thresholdPercent`, default 90), the extension switches to the **first account in your
sidebar order that has room**: saved, not the active one, not needing a sign-in, and
under the threshold. It checks the list from the top every time; it does not keep a
"where I was" pointer, so it is not a strict round-robin. A cooldown stops it switching
again straight away.

Example with three accounts in sidebar order A, B, C:

1. You are on **A**. A hits the threshold, so the extension switches to **B** (the first
   below A with room).
2. You work on B for four hours. During that time A's 5-hour window resets (the "resets
   in ..." countdown on its row reaches zero), so A is under the threshold again.
3. B hits the threshold. The extension looks from the top: A has room, so it switches
   back to **A**, not on to C.
4. C is used only when A and B are both over the threshold at the same moment.

Two things are separate here: the usage window reset is Anthropic's clock and is what
makes an account eligible again; the token refresh the extension does an hour before a
login expires keeps the login alive but has nothing to do with usage.

If the Hiventiq byok library's own auto-switch is also on, note that it uses a different
rule (the account with the most room left, needing at least its "min gain"), so keep
auto-switch on in only one of the two.

### Questions

**Auto-switch was on, but my account ran out before it switched. Why?**

The threshold was too close to the limit for how fast you were using it. The extension
reads usage every `hiventiqByok.pollSeconds` seconds (default 300, minimum 60, because
Anthropic rate-limits the usage endpoint) and switches only on a reading at or above the
threshold. A script or a busy session can go from the low 90s to the limit inside one
poll, so with a threshold of 97 the first reading over the line often arrives after the
window is already spent. The switch then happens, but Claude has already refused the
request. Keep the threshold at the default 90 or lower (85 for script-driven work) so
there are two or three polls of headroom.

Two more things to check:

- A Claude, Codex or Grok session that is already running keeps the login it started with. The
  switch rewrites the stored login, so only sessions started after it use the new
  account. A script should start a new session per task, or restart after a switch.
- The switch runs inside VS Code. If VS Code was closed or asleep while the script ran,
  nothing could switch. (The Hiventiq byok library's own auto-switch is a separate
  setting with its own threshold.)

**Auto-switch did nothing and nothing was shown. Why?**

There was no account to switch to, or the cooldown was still running. A target must be
saved, not marked "Needs sign-in", have a usage reading, and be under the threshold
itself. After one auto-switch the extension waits `hiventiqByok.autoSwitch.cooldownMinutes`
(default 30) before another for the same provider. During a usage-endpoint rate limit
(HTTP 429) the last good reading is reused, marked stale, which can sit under the
threshold while real usage is past it.

## Install

From the Marketplace: search for **BYOK** by Hiventiq in the Extensions view, or
install `hiventiq.hiventiq-byok` from the command line:

    code --install-extension hiventiq.hiventiq-byok

From a `.vsix` (a GitHub Release asset, or your own `npm run package` build):

    code --install-extension hiventiq-byok-<version>.vsix --force

Then reload the window (**Developer: Reload Window**). You also need the Claude Code,
Codex and/or Grok CLI installed and signed in at least once.

## Use

1. Sign in the normal way (`claude login`, `codex login` and/or `grok login`), then click `+`
   in the sidebar (**Save Current Login**). It saves the live login of every tool
   that has one and names any tool whose login it could not find.
2. Repeat for each account (sign in as the next one, click `+`).
3. Click a status bar item, or an account row, to switch.

If a login you just made does not show up, run **Hiventiq BYOK: Refresh Usage** (the
refresh icon in the sidebar title bar) or reload the window; the extension re-reads the
CLI files on every poll (`hiventiqByok.pollSeconds`, default 2 minutes).

After a switch, start a new Claude conversation (or restart the Codex or Grok session) or
reload the window: the tools read their login when a session starts.

Some plans have only one usage window (for example weekly only); the extension
shows only the windows the account actually has.

## How it works

Claude: `~/.claude/.credentials.json` and the `oauthAccount` block of `~/.claude.json`.
On macOS Claude Code keeps that login in the login keychain instead (item
`Claude Code-credentials`); the extension reads and writes the item through the
`security` tool and falls back to the file only when there is no item. Codex:
`~/.codex/auth.json` (or `$CODEX_HOME/auth.json`). Codex must store its login in that
file (its default); a Codex login kept in the OS keychain is not supported. Grok:
`~/.grok/auth.json` (or `$GROK_HOME/auth.json`). A Grok sign-in with no email on it (one made
through an X account) is named `grok-` and the first 8 characters of its user id; rename it with
the pencil. The extension never calls xAI: the Grok CLI refreshes its own login, and Grok shows no
usage to read.

Saved logins are kept in VS Code's SecretStorage (encrypted by your OS). Before every
switch it backs the files up (newest 10 kept; a keychain login is copied to a file in
the same backup folder) and saves the login it is leaving. It
refreshes only saved accounts' tokens, never the live one: the CLI owns that. Saved
tokens are renewed an hour before they expire while VS Code is open.

> **Also using the Hiventiq byok library?** Leave auto-switch on in only one of the
> two, and leave `hiventiqByok.shareWithByok` on so they share logins instead of
> signing each other out. Details follow.

If the Hiventiq byok library also runs on this machine, both keep every saved login in
one per-user folder (`%LOCALAPPDATA%\Hiventiq\byok\accounts` on Windows,
`~/.local/share/hiventiq/byok/accounts` elsewhere, owner-only), so each shows every
account and only one of them refreshes a token at a time: this extension while VS Code
is open, byok otherwise. A vendor refresh token can be used once, so two programs
refreshing the same login would otherwise sign each other out. Turn it off with
`hiventiqByok.shareWithByok`; `hiventiqByok.sharedAccountsDir` picks another folder
(it must match byok's `BYOK_SHARED_ACCOUNTS_DIR`).

Usage comes from Anthropic's `/api/oauth/usage` and ChatGPT's `/backend-api/wham/usage`,
unofficial endpoints those tools use themselves.

## Privacy

Your logins never leave your machine: they are stored in VS Code's SecretStorage
(encrypted by your OS), in the Claude/Codex/Grok CLIs' own files, and (unless turned off) in
the owner-only folder shared with the byok library, at the same protection level as the
CLIs' own credential files. The only network
calls go to Anthropic (`api.anthropic.com`, `console.anthropic.com`) and OpenAI
(`chatgpt.com`, `auth.openai.com`), the same endpoints those tools use. Nothing is
sent to Hiventiq or any third party, and there is no telemetry.

## Support

Issues and questions: https://github.com/Hiventiq/byok_vsc/issues

## License

Apache License 2.0 (see `LICENSE` and `NOTICE`). It includes an express patent grant
from contributors to everyone who uses the software.

## Develop

    npm install
    npm test
    npm run package      # builds the single minified file and a .vsix

Layout: `src/core` pure logic, `src/data` files and HTTP, `src/services` business
logic (one provider per tool in `services/providers`), `src/ui` VS Code views,
`src/extension.js` wiring only. Adding another tool means one provider file plus its
files/API modules.

## Releasing

On macOS, see [docs/releasing-on-mac.md](docs/releasing-on-mac.md) for the step-by-step runbook.

Two scripts do the work (PowerShell, Windows). Settings for your machine go in
`scripts/local.ps1`; copy `scripts/local.example.ps1`.

1. Bump `version` in `package.json` and add a `## <version>` section to `CHANGELOG.md`.
   Read this README against the change and update it if anything a user sees or sets
   changed; if nothing does, say so with `-ReadmeUnchanged "<why>"` in the next step.
2. `scripts\push-to-github.ps1 -Message "summary"` audits the change (tests, package, secret
   scan, changelog section, README reviewed), opens a pull request, waits for the tests
   (Linux and Windows) and SonarCloud, and merges only if all are green. It refuses a change
   that leaves `README.md` untouched unless `-ReadmeUnchanged` is given.
3. `scripts\release-to-marketplace.ps1` checks that `main` is green, tags `v<version>` (the
   **CI and release** workflow builds the GitHub Release), then publishes that exact `.vsix`
   to the Marketplace with your `az login`.

Without the scripts: tag with `git tag v<version> && git push origin v<version>`, then run the
manual **Publish to Marketplace** workflow (needs the repository secret `VSCE_PAT`) or
`npx @vscode/vsce publish --azure-credential`.
