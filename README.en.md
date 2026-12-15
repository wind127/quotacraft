# QuotaCraft · Save room for tests and fixes

**You have 59% of your Codex quota left. Can you fit in a refactor before release?**

When several projects share one Codex budget, enter your deadlines and cost estimates. QuotaCraft sets aside time-window reserves, includes the cost of finishing each task and shows what can start now.

**[Run the demo](#run-the-demo)** · [Full dashboard](docs/assets/dashboard-desktop.png) · [Mobile view](docs/assets/dashboard-mobile.png) · [中文](README.md)

![The first three tasks fit. The refactor needs 27 percentage points and only 12 remain.](docs/assets/demo-schedule.png)

The sample reserves 20 of the 59 percentage points for emergencies. The login fix, integration tests and docs use another 27. That leaves 12 for a refactor estimated at 27. The dashboard uses Chinese labels and synthetic data.

## Run the demo

Paste this into an assistant with terminal access.

```text
Run https://github.com/wind127/quotacraft locally in demo mode with execution off. Check /api/health and share the URL.
```

Or use Git and Node.js 22.13+ to start the demo without an account.

```sh
git clone https://github.com/wind127/quotacraft.git
cd quotacraft
npm ci
npm run demo
```

Open [127.0.0.1:4318](http://127.0.0.1:4318). The [health endpoint](http://127.0.0.1:4318/api/health) should show both `ok` and `demo` as `true`. Stop with Ctrl+C. For a production build, run `npm run build` followed by `npm run start:demo`.

**To plan with your own quota**, stop the demo, run `npm run build`, install the Codex CLI, sign in with `codex login` and run `npm start`. Task execution is opt-in.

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
