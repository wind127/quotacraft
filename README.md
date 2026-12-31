# QuotaCraft · Save room for tests and fixes

**English** · [简体中文](README.zh-CN.md) · [Quick start](#quick-start) · [Offline demo](#offline-demo) · [Connect Codex](#connect-codex) · [Desktop](docs/assets/dashboard-desktop.png) · [Mobile](docs/assets/dashboard-mobile.png)

**59% left in Codex. Only 12 percentage points free for new work.**

For developers sharing one quota across projects, QuotaCraft uses deadlines and cost estimates to plan the next release. In this example, three tasks need 27 points and emergencies get 20. The 27-point refactor has to wait.

[![Simulated release schedule: 59 pp left, 20 pp reserved, 27 pp used by three tasks, leaving 12 pp — not enough for a 27 pp refactor.](docs/assets/release-budget.svg)](docs/assets/demo-schedule.png)

## Quick start

Paste this into a local coding assistant. Installing dependencies needs internet. The demo uses simulated data and requires no Codex login or API key.

```text
Follow the Quick start at https://github.com/wind127/quotacraft to run the offline demo locally with task execution off, verify why the 27-point refactor must wait and return the dashboard URL without connecting my account.
```

For a new checkout, use Git and Node.js 22.13+. Leave `QUOTACRAFT_ALLOW_EXEC` unset or set to `0`. If the dependencies are already installed, keep your existing data and skip to the demo.

```sh
git clone https://github.com/wind127/quotacraft.git
cd quotacraft
npm ci
```

### Offline demo

Run this from the repository folder. Both modes use the same port and separate databases. **Before switching either way, stop the running service with Ctrl+C in its terminal.**

The dashboard starts in Simplified Chinese. Choose **English** for scheduling states, task actions and execution settings. **Settings → Run queue automatically** stays disabled in demo mode and when execution is off. Changing the display language never enables execution. Other screens and some diagnostics remain Chinese. CLI usage and input errors include English.

```sh
npm run demo
```

Open [the dashboard](http://127.0.0.1:4318) and check that [health](http://127.0.0.1:4318/api/health) shows `ok: true` and `demo: true`. In **任务安排** (Task schedule), the first three tasks fit. The export refactor needs **27 pp** including 5 for finishing, but only **12 pp** remain after the 20-point reserve and the first three tasks. The last row recommends deferring it. `pp` means quota percentage points.

![The first three tasks fit. The refactor needs 27 percentage points and only 12 remain.](docs/assets/demo-schedule.png)

[Full desktop dashboard](docs/assets/dashboard-desktop.png) · [Mobile view (25 pp reserved)](docs/assets/dashboard-mobile.png)

<a id="personal-setup"></a>

## Connect Codex

Only continue if you want to read your own quota. Stop the demo with Ctrl+C. Install the [Codex CLI](https://developers.openai.com/codex/cli/) and sign in with your ChatGPT subscription. No OpenAI API key is needed. Leave task execution off and reuse your existing data directory.

```sh
npm run build
npm start
```

Open [the dashboard](http://127.0.0.1:4318). In [state](http://127.0.0.1:4318/api/state), look for `quota.source = codex`, a fresh `observedAt` and nonempty `windows`. If prompted, run `codex login` locally and refresh.

<details>
<summary>Diagnose missing readings and check the data folder</summary>

1. Open [the dashboard](http://127.0.0.1:4318). The [health endpoint](http://127.0.0.1:4318/api/health) must show `ok: true` and `demo: false`.
2. Reuse the CLI session: run `codex --version` in the same terminal. If missing, [install the CLI](https://developers.openai.com/codex/cli/) with platform-specific optional dependencies. If needed, set `QUOTACRAFT_CODEX_BIN` to the executable or `bin/codex.js` and restart QuotaCraft. Only if sign-in is missing or expired, run `codex login` locally with your ChatGPT account and refresh.
3. Verify a live reading in `/api/state` with `quota.source = codex`, nonempty `windows`, a fresh `observedAt` and no sync errors. Cached or manual entries alone do not confirm a live connection.
4. Share the URL, data directory (`~/.quotacraft/state.sqlite` by default) and restart command. Stop with `Ctrl+C` and resume with `npm start`.

</details>

## Features

- **Delivery-first scheduling** — prioritizes must-do work, deadlines and conservative cost intervals, adding a separate finishing/verification reserve to every task.
- **Transparent decisions** — enforces every provider-reported window; missing, expired or stale observations never admit work, and high-importance work is never silently downgraded.
- **Burn-rate transparency** — estimates consumption speed only when at least three consecutive same-account readings span 10+ minutes with net usage.
- **Opt-in serial execution** — explicit `QUOTACRAFT_ALLOW_EXEC=1` runs one `codex exec` task at a time inside `workspace-write` sandboxing, stops owned process trees at reserve/runtime limits, saves a bounded summary, and requires human review before marking completion.
- **Evidence-tiered resets** — keeps scheduled refills, public announcements, banked resets, observed account restorations and optional community forecasts strictly separated.
- **Web + CLI + MCP** — all three share one local SQLite database; no OpenAI API key, `auth.json` reads, account rotation or hidden OS background jobs.

[Architecture](docs/ARCHITECTURE.md) · [Forecast model](docs/FORECAST.md) · [Offline eval](evals/QUALITY.md) · [Security](SECURITY.md) · [Release notes](docs/RELEASE.md)

### Optional task execution

Manual quota entries support planning only; real execution requires fresh Codex observations and `QUOTACRAFT_ALLOW_EXEC=1`:

```bash
# macOS / Linux
QUOTACRAFT_ALLOW_EXEC=1 npm start
```

```powershell
# Windows PowerShell
$env:QUOTACRAFT_ALLOW_EXEC='1'
npm start
```

Resumption starts a **fresh Codex session + persisted checkpoint + original working directory** rather than claiming lossless conversation continuity.

## CLI

```bash
node dist/cli.js status --refresh
node dist/cli.js plan
node dist/cli.js add examples/task.json
node dist/cli.js import-signals examples/signals.json
```

`examples/signals.json` ships as an empty array so synthetic history never enters your local forecast model.

## MCP

```toml
[mcp_servers.quotacraft]
command = "node"
args = ["/absolute/path/quotacraft/dist/cli.js", "mcp"]
```

Seven stdio tools: `quota_status`, `task_create`, `task_preflight`, `task_checkpoint`, `task_resume`, `task_complete` and `schedule_plan`. Recommended loop: create → preflight before expensive phases → honor `ready/wait` → checkpoint → resume and recheck → explicitly record acceptance. MCP admission is advisory and depends on the host.

## Environment variables

This app does not auto-load `.env` (`.env.example` is documentation only). Run one Web server per data directory.

| Variable                | Default         | Purpose                                                                 |
| ----------------------- | --------------- | ----------------------------------------------------------------------- |
| `QUOTACRAFT_PORT`       | `4318`          | Local dashboard port                                                    |
| `QUOTACRAFT_DATA_DIR`   | `~/.quotacraft` | Private SQLite data directory                                           |
| `QUOTACRAFT_ALLOW_EXEC` | `0`             | Opt-in flag to allow spawning `codex exec` tasks                        |
| `QUOTACRAFT_CODEX_BIN`  | Auto-detected   | Absolute path to Codex executable or `bin/codex.js`                     |
| `X_BEARER_TOKEN`        | Unset           | Optional official X API token for public reset signals (may incur fees) |

## Verification

```bash
npm run check
npm run test:e2e
```

E2E uses Edge locally and Chromium in CI with synthetic data and zero model calls. Tests cover scheduler boundaries, quota interpretation, process lifecycle, a real stdio MCP handshake, HTTP origin/host controls, desktop/mobile workflows, reduced motion and keyboard focus.

## Honest scope

v0.1.1 is an MVP. Task costs are user estimates in quota percentage points, not tokens. Account-wide changes during execution are not exact per-task attribution. Forecasts are experimental, uncalibrated and never authorize mandatory work on speculative future capacity. Browser notifications require the tab to remain open.

[MIT license](LICENSE). Independently developed; not affiliated with OpenAI.

[![Local-first](https://img.shields.io/badge/privacy-local--first-007f72?style=flat-square)](#honest-scope) [![Node.js 22+](https://img.shields.io/badge/node.js-22.13%2B-3265bc?style=flat-square)](#personal-setup) [![MCP](https://img.shields.io/badge/protocol-MCP-3265bc?style=flat-square)](#mcp) [![MIT](https://img.shields.io/badge/license-MIT-536579?style=flat-square)](LICENSE) [![CI](https://github.com/wind127/quotacraft/actions/workflows/ci.yml/badge.svg)](https://github.com/wind127/quotacraft/actions/workflows/ci.yml)
