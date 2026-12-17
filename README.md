# QuotaCraft · Save room for tests and fixes

**You have 59% of your Codex quota left. Can you fit in a refactor before release?**

[简体中文](README.zh-CN.md) · **[Connect Codex](#connect-codex)** · [Full dashboard](docs/assets/dashboard-desktop.png) · [Mobile view (25 points reserved)](docs/assets/dashboard-mobile.png)

When several projects share one Codex budget, enter your deadlines and cost estimates. QuotaCraft sets aside time-window reserves, includes the cost of finishing each task and shows what can start now.

![The first three tasks fit. The refactor needs 27 percentage points and only 12 remain.](docs/assets/demo-schedule.png)

The sample reserves 20 of the 59 percentage points for emergencies. The login fix, integration tests and docs use another 27. That leaves 12 for a refactor estimated at 27. The dashboard uses Chinese labels and synthetic data.

## Connect Codex

Send this to an assistant with local terminal access.

```text
Use README.md in https://github.com/wind127/quotacraft. Verify my Codex quota sync, ask only if sign-in is needed and keep task execution off.
```

### Personal setup

Use Git, Node.js 22.13+ and the Codex CLI. Reuse the current installation and data. Leave `QUOTACRAFT_ALLOW_EXEC` unset or set it to `0`. For a new installation run the following commands.

```sh
git clone https://github.com/wind127/quotacraft.git
cd quotacraft
npm ci
npm run build
npm start
```

1. Open [the dashboard](http://127.0.0.1:4318). The [health endpoint](http://127.0.0.1:4318/api/health) must show `ok: true` and `demo: false`.
2. Reuse the CLI session. Run `codex --version` in the same terminal. If missing, [install the CLI](https://developers.openai.com/codex/cli/) with platform-specific optional dependencies. If needed, set `QUOTACRAFT_CODEX_BIN` to the executable or `bin/codex.js` and restart QuotaCraft. Only if needed, have the owner run `codex login` locally with their ChatGPT subscription, then refresh. No API key is required.
3. Verify a new reading from `quota.source = codex` with nonempty windows and a fresh timestamp in `/api/state`. Check for sync errors. Stored or manual readings alone do not confirm a live connection.
4. Share the URL, data folder and restart command. Stop with Ctrl+C and resume with `npm start` in the same environment. The database defaults to `~/.quotacraft/state.sqlite`.

For an optional offline tour, stop the service and use `npm run demo`. It uses a separate database.

[Architecture](docs/ARCHITECTURE.md) · [Forecast model](docs/FORECAST.md) · [Security](SECURITY.md)

## Features

- Prioritize must-do work, then deadlines and conservative cost intervals.
- Allocate a separate finishing/verification reserve to every task.
- Enforce each provider-reported window; missing, expired or stale observations do not admit work.
- Opt-in serial `codex exec` queue with explicit model/effort selection and `workspace-write` sandboxing.
- Stop owned process trees at quota reserves or runtime limits, retain a bounded assistant summary, and require review before recording completion.
- Separate scheduled refills, public announcements, banked resets and observed account restoration.
- Optional official X API ingestion and separately labelled community forecasts.
- Conditional historical reset estimates that remain unavailable when evidence is insufficient.
- Persist tasks, checkpoints, quota metadata, notifications and audit records in SQLite.
- No OpenAI API key, auth-file reads, account rotation, reset purchases or hidden OS background jobs.

Manual quota entry supports planning only; execution requires fresh real Codex observations. To enable execution, set `QUOTACRAFT_ALLOW_EXEC=1`, populate each task's absolute workspace and prompt, then enable automatic queue progression or start tasks individually.

```powershell
$env:QUOTACRAFT_ALLOW_EXEC='1'
npm start
```

Run one Web service per data directory. `QUOTACRAFT_DATA_DIR` defaults to `~/.quotacraft`. Demo and real state use separate files. This app does not load `.env` automatically.

## MCP

```toml
[mcp_servers.quotacraft]
command = "node"
args = ["/absolute/path/quotacraft/dist/cli.js", "mcp"]
```

Tools: `quota_status`, `task_create`, `task_preflight`, `task_checkpoint`, `task_resume`, `task_complete`, `schedule_plan`.

Create → preflight before expensive work → honor ready/wait → checkpoint → resume and recheck → explicitly record acceptance. MCP admission is advisory and depends on the host; it cannot constrain other devices or interrupt an in-flight generation.

## Verification

```bash
npm run check
npm run test:e2e
```

E2E uses Edge locally and Chromium in CI. No model calls are needed by the automated test suite. Tests cover scheduler boundaries, quota interpretation, process lifecycle, a real stdio MCP handshake, HTTP origin/host controls, desktop/mobile workflows, reduced motion and keyboard focus.

## Honest scope

v0.1.1 is an MVP. Task costs are user estimates in quota percentage points, not tokens. Account-wide changes during execution are not exact task attribution. Forecasts are experimental, uncalibrated and never authorize mandatory work on speculative future capacity. Resumption uses a fresh session plus checkpoint, rather than claiming lossless conversation continuity. Notifications require the browser page to remain open. Official X API access is optional and may incur provider fees.

MIT. Independently developed; not affiliated with OpenAI.
