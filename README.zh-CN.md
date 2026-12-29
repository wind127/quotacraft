# QuotaCraft · 发版前，给 Codex 留够测试和修复额度

[English](README.md) · **简体中文** · [快速开始](#快速开始) · [离线演示](#离线演示) · [正式部署](#正式部署) · [读取真实额度](#读取真实额度)

**Codex 额度还剩 59%，能分给新任务的只有 12 个百分点。**

几个项目共用一份 Codex 额度时，输入截止时间和预估用量，让 QuotaCraft 排出发版前能做的任务。下图中三项工作要用 27 个百分点，应急预留 20，重构还要 27，只能等重置。

[![模拟发版排期。剩余 59 个百分点，预留 20，三项工作占 27。余下 12，不够再做预计 27 的重构。](docs/assets/release-budget.svg)](docs/assets/demo-schedule.png)

<a id="一键部署"></a>

## 快速开始

把下面这句话发给能使用终端的本机助手。安装依赖需要联网，演示使用模拟数据，无需登录 Codex 或提供 API 密钥。

```text
请按 https://github.com/wind127/quotacraft 的快速开始在本机运行离线演示，保持任务执行关闭，不连接我的账号，核对需要 27 个百分点的重构为何暂缓，返回控制台地址。
```

首次安装需要 Git 和 Node.js 22.13+。确认当前进程的 `QUOTACRAFT_ALLOW_EXEC` 未设置或为 `0`。已装好依赖时，保留已有数据，直接进入离线演示。

```sh
git clone https://github.com/wind127/quotacraft.git
cd quotacraft
npm ci
```

### 离线演示

在仓库目录执行下方命令。演示和个人服务共用端口，数据库各自独立。**无论往哪边切换，都先在当前服务的终端按 Ctrl+C 停止它。**

控制台默认简体中文。选择 **English** 可切换排程状态、任务操作和执行设置。演示模式或未授权执行时，「调度设置 → 自动推进任务队列」保持禁用。切换显示语言不会开启执行。其他页面和部分诊断仍为中文。命令行用法和输入错误附英文说明。

```sh
npm run demo
```

打开[本机控制台](http://127.0.0.1:4318)，确认[健康检查](http://127.0.0.1:4318/api/health)显示 `ok: true`、`demo: true`。在「任务安排」里，前三项可以开始。导出重构需要 **27 个百分点**，其中 5 个用于收尾。扣掉 20 个百分点的应急预留和前三项预算后，只剩 **12 个百分点**，所以最后一行建议暂缓重构。`pp` 表示额度百分点。

![登录修复、集成测试、部署文档可以开始，导出重构因预算不足暂缓](docs/assets/demo-schedule.png)

[完整控制台](docs/assets/dashboard-desktop.png) · [手机视图（预留 25 个百分点）](docs/assets/dashboard-mobile.png)

## 正式部署

需要读取自己的额度时，再按 Ctrl+C 停止演示。安装 [Codex CLI](https://developers.openai.com/codex/cli/) 并使用 ChatGPT 订阅账号登录，无需 OpenAI API 密钥。保持任务执行关闭，复用已有的数据目录。

```sh
npm run build
npm start
```

打开[本机控制台](http://127.0.0.1:4318)，在[状态数据](http://127.0.0.1:4318/api/state)核对 `quota.source = codex`、最新 `observedAt` 和非空的 `windows`。若提示登录，在本机执行 `codex login` 后刷新。

<details>
<summary>未读到额度时检查登录和数据目录</summary>

1. 打开 [本机控制台](http://127.0.0.1:4318)。[状态接口](http://127.0.0.1:4318/api/health) 应显示 `ok: true`、`demo: false`。程序启动时会读取订阅额度。
2. 先复用现有登录。在启动服务的终端运行 `codex --version`。未安装时按 [Codex CLI 指南](https://developers.openai.com/codex/cli/)安装。若报缺平台依赖，请确认允许安装 npm 可选依赖并重新安装 CLI。若终端可用而服务找不到 CLI，核对安装路径和 `QUOTACRAFT_CODEX_BIN`。仅在订阅登录缺失或失效时提示本人在本机执行 `codex login` 并选择 ChatGPT。无需交出令牌或密钥。修改路径后重启 QuotaCraft，登录后刷新额度。首次同步成功前，页面应显示尚未取得额度。
3. 在控制台或 `/api/state` 核实本次同步获得 `quota.source = codex`、非空 `windows`、新的 `observedAt`，并且没有同步错误。旧快照或手动数据不能证明已接通。可在「任务安排」查看本人添加的任务，不要启动执行队列。
4. 交付实际网址、数据目录与重启方法。默认数据库为 `~/.quotacraft/state.sqlite`。按 Ctrl+C 停止，在原目录用相同环境运行 `npm start` 恢复。更换设备前先停止服务并备份数据目录。

</details>

## 从计划到验收

- **先保证交付**：必做任务优先，截止时间参与排序；每个任务单独预留测试、修复和收尾预算。
- **每项安排都有理由**：显示可开始、暂缓、截止风险、预算和模型档位；高质量任务不会因额度低而自动降档。
- **可选队列**：可显式启用串行 `codex exec` 队列。监测额度预留线、数据有效期和运行时间，保存摘要并暂停自己启动的进程树。
- **验收之后才计为完成**：进程成功退出进入待验收，由用户确认；保留截止时间和估计误差记录。
- **重置有证据层级**：正常周期恢复、Tibo 公开信号、赠送重置次数和本账号额度恢复分别记录。概率、预告和账号观测不混为一谈。
- **Web + CLI + MCP**：使用同一个本地 SQLite 数据库，无需 OpenAI API Key，不读取 `auth.json`，不安装系统后台任务。

## 读取真实额度

[正式部署](#正式部署)后每两分钟通过 `codex app-server` 同步。失败时保留最后读数并提示原因。若当前账号不提供订阅额度，可手动录入数值用于规划，自动同步仍待接通。

## 查看消耗速度的依据

趋势卡会列出有效读数、覆盖分钟和估计依据。最新读数确定账号和窗口，历史样本按时间排序，同一时刻只用最后一条。至少三次连续读数跨十分钟，且有净消耗时才估算速度。未来时间、无效百分比和已重置窗口不会生成耗尽预测。若预计可用至重置，卡片会直接注明。

[预测方法](docs/FORECAST.md) · [离线评测与复跑方法](evals/QUALITY.md) · [架构与接口](docs/ARCHITECTURE.md) · [安全边界](SECURITY.md) · [版本说明](docs/RELEASE.md)

## 常用流程

1. 同步真实额度，或从官方用量界面手动录入；手动数据只用于规划。
2. 添加任务、项目、重要性、截止时间、预计分钟数和成本区间。成本单位是 **pp（额度百分点）**，不是 token。最高估计与收尾预留之和作为准入预算，保守应用于每个暴露窗口。
3. 设置应急预留（默认 20%）和三个质量档位的模型 ID，使用账号实际可用的模型。
4. 根据计划推进任务。需要暂停时记录改动、检查结果、剩余工作和安全的下一步。
5. 确认验收后记录完成；执行输出只是辅助证据，不自动认定任务通过。

### 显式启用自动执行

默认只规划，不启动模型。执行真实任务需要在启动时允许执行，并为任务填写存在的绝对工作目录和执行说明：

```bash
# macOS / Linux
QUOTACRAFT_ALLOW_EXEC=1 npm start
```

```powershell
# Windows PowerShell
$env:QUOTACRAFT_ALLOW_EXEC='1'
npm start
```

可以逐项点击“执行”，或在设置里启用“自动推进任务队列”。执行器一次只启动一个任务，采用 `workspace-write` 沙箱和非交互审批；对现有项目仍应使用 Git 管理改动。任务说明会附带验收要求和已有断点。模型不存在或启动失败时暂停，不会自动更换为另一模型。

服务每 15 秒检查管理中的任务，每两分钟刷新真实额度。触及预留线、读取过期或超过运行时间上限时，停止其进程树并保存最后可用的助手摘要。服务异常退出后，原任务恢复为已暂停，用户检查文件与残留进程后再恢复。

当前恢复采用**新 Codex 会话 + 持久化断点 + 原工作目录**，不假装能无损续接旧上下文。保存的 `sessionId` 用于诊断。不会自动兑换 banked reset、购买额外额度或发布任务产生的改动。

### 重置预测与提醒

同步过多个 Codex 账号时，可以展开「已观测的 Codex 账号」核对匿名编号、套餐、各账号最紧张窗口的剩余额度和最后观测时间。只读取当前登录账号，历史列表来自本机保留的最近 2,000 条快照。不会登录或轮询其他账号，也不会把额度相加。运行期间切换账号或套餐会触发暂停。

读数过期后暂停消耗速度预测。窗口长度或重置时刻改变时，从新窗口重新积累样本。服务未给出重置时间时，进入预留区间只提醒一次，离开后再次进入才会重新提醒。

同账号、同套餐、同一窗口的到期提醒跨重启去重。到达预定时间后需重新读取额度，只有已用比例实际下降至少 10 个百分点才提示恢复。同步失败会保留上次读数，暂停使用该 Codex 读数调度。服务每两分钟重试，也可手动同步。成功后重新核算，已暂停的任务仍需本人确认再恢复。

- 本地模型使用导入的明确全体用户重置记录，提供 24h、72h、7d 实验估计；数据不足显示“历史样本不足”。见 [模型说明](docs/FORECAST.md)。
- 手动添加原帖和时间会明确标记为手动来源。
- 可选 `X_BEARER_TOKEN` 使用官方 X API 读取 `@thsottiaux` 的公开帖子；服务每 15 分钟检查一次，X API 可能计费。未配置时不调用。
- “社区预测”按钮读取 [Codex Reset Observatory](https://github.com/gussuri/codex-reset-observatory) 的公开只读 API；第三方概率单独展示，**不参与任务执行决策**。
- “临时重置机会预算”默认关闭。开启后，只有未来 24 小时内的明确全体重置预告，才能为可延期任务释放指定的少量预留。预测概率本身不会扩大预算。
- 通知包含预留线、正常恢复、意外账号恢复、公告、任务暂停和待验收。在设置中启用浏览器通知并保持页面打开；页面关闭时，消息仍保存在本地，但不会发送系统推送。

## CLI

```bash
node dist/cli.js status --refresh
node dist/cli.js plan
node dist/cli.js add examples/task.json
node dist/cli.js import-signals examples/signals.json
```

`examples/signals.json` 为空数组，避免把编造历史带入真实模型。信号格式见 [架构文档](docs/ARCHITECTURE.md)。

## MCP 接入

以 [Codex MCP 配置](https://developers.openai.com/codex/mcp/) 为例，将以下内容加入自己的 `config.toml`，替换为实际绝对路径：

```toml
[mcp_servers.quotacraft]
command = "node"
args = ["C:/path/to/quotacraft/dist/cli.js", "mcp"]
```

可选环境变量应与 Web 控制台使用一致的数据目录：

```toml
[mcp_servers.quotacraft.env]
QUOTACRAFT_DATA_DIR = "C:/path/to/quotacraft-data"
```

提供 7 个工具：`quota_status`、`task_create`、`task_preflight`、`task_checkpoint`、`task_resume`、`task_complete`、`schedule_plan`。推荐流程：创建任务 → 每个昂贵阶段前 preflight → 根据 `ready/wait` 决定执行 → 保存断点或记录验收。

MCP 是宿主遵守的准入协议，不能强制限制宿主已经发出的模型请求，也不能停止其他设备消耗。MCP 不自行启动任务执行器或后台轮询。

## 环境配置

环境变量由启动环境提供；项目不会自动加载 `.env`。`.env.example` 仅作为配置说明。

| 变量                    | 默认值          | 作用                                       |
| ----------------------- | --------------- | ------------------------------------------ |
| `QUOTACRAFT_PORT`       | `4318`          | 本机控制台端口                             |
| `QUOTACRAFT_DATA_DIR`   | `~/.quotacraft` | 私有数据目录                               |
| `QUOTACRAFT_ALLOW_EXEC` | `0`             | 是否允许启动 Codex 任务                    |
| `QUOTACRAFT_CODEX_BIN`  | 自动发现        | Codex 可执行文件或 `bin/codex.js` 绝对路径 |
| `X_BEARER_TOKEN`        | 未配置          | 可选的官方 X API 访问令牌                  |

Windows 自动发现 npm 全局安装的 `@openai/codex/bin/codex.js`；自定义安装可以显式指定路径。不执行 `.cmd/.bat/.ps1` 包装器，以避免 shell 参数注入。

## 开发与验证

```bash
npm run check       # 类型、核心测试、生产构建
npm run test:e2e    # 桌面和 375px 视口浏览器验收
```

本机 E2E 默认使用 Microsoft Edge。CI 使用 Chromium，并通过 Playwright 安装浏览器；测试与运行示例使用合成数据，不消耗模型额度。

测试覆盖多个额度窗口、截止排序、收尾预算、过期数据、账户与周期切换、事件去重、预测边界、串行执行、进程暂停、验收流程、真实 stdio MCP 握手、跨站请求拒绝和表单键盘焦点。

## 当前边界

- 这是可运行的 **v0.1.1 MVP**，目标为 Codex / ChatGPT Work 的可观测订阅额度，不宣称覆盖 ChatGPT 网页上的所有模型限额。
- 成本区间目前由用户填写；短时间、同账号、同周期的连续读数用于估算消耗速度，尚未自动学习单任务成本模型。
- 模型价格不等于订阅额度权重，切换低价模型不保证按比例节省订阅额度。每个窗口的真实消耗仍以官方读数为准。
- 执行中观测的额度变化可能包括其他设备消耗，不是精确单任务归因。
- 预测尚未用足够真实事件校准。没有公开的重置排期，也没有额度不耗尽保证。
- 当前只提供本机浏览器提醒。移动推送、多账号、自动重置兑换、跨模型池调度和自然语言任务解析尚未实现。

## 参考与来源

实现为独立编写，没有复制调研仓库的源码。机制参考 [官方 Codex App Server](https://learn.chatgpt.com/docs/app-server)、[MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)；竞品调研包含 [Tibo Reset Radar](https://github.com/RZX00/tibo-reset-radar)、[Usage Guard](https://github.com/agent-layer-mcp/usage-guard)、[Codex Quota Guard](https://github.com/valentine-89/codex-quota-guard-mcp)、[Codex Fuel Gauge](https://github.com/zcor/codex-fuel-gauge) 和 [Tokenmax](https://github.com/danieldrinhausen/Tokenmax)。

[MIT License](LICENSE)。独立社区项目，与 OpenAI 无隶属关系。

[![本地优先](https://img.shields.io/badge/privacy-local--first-007f72?style=flat-square)](#当前边界) [![Node.js 22+](https://img.shields.io/badge/node.js-22.13%2B-3265bc?style=flat-square)](#正式部署) [![MCP](https://img.shields.io/badge/protocol-MCP-3265bc?style=flat-square)](#mcp-接入) [![MIT](https://img.shields.io/badge/license-MIT-536579?style=flat-square)](LICENSE) [![CI](https://github.com/wind127/quotacraft/actions/workflows/ci.yml/badge.svg)](https://github.com/wind127/quotacraft/actions/workflows/ci.yml)
