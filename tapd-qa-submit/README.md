# tapd-qa-submit — 提测文案生成

给一个 TAPD 需求（或续上一轮的需求上下文），产出 16 行两列「提测」表格，并可直接落到阿里邮箱：

1. **对话里的 Markdown 表格**（评审视图）
2. **阿里邮箱**：默认写**草稿箱**（IMAP APPEND）；send 模式才真发（SMTP）

> 不推剪贴板、不落 HTML 备份文件（用户 2026-11-11 明确要求）。表格 HTML 只在 `%TEMP%` 临时存在，作为 `mail.py` 的输入，发完即删。
>
> AI 加载的规则文件是 `SKILL.md`；本 README 只给人看。

## 触发方式与模式

| 说法（关键词） | 模式 | 结果 |
|---|---|---|
| `提测`、`提测这个需求`、`生成提测内容/文案`、`提测单`、`提测邮件`、`写好提测邮件`、`写提测草稿`、`/tapd-qa-submit` | **draft**（默认） | 出 Markdown 表格 + 写进草稿箱，**不发送**（「写好提测邮件」= 只写草稿） |
| `发送提测邮件`、`发送提测`、`把提测邮件发出去/发给他`、`/tapd-qa-submit:send` | **send** | 校验全过才直接发送；任何字段不确定会先停下来问，确认前不发 |
| `初始化提测配置`、`配置提测邮箱`、`提测配置`、`/tapd-qa-submit:init` | **init** | 自动检查环境、**生成 mail.json 模板并告诉你在哪填**；不出稿、不发信 |

命令后缀统一用冒号（`:send` / `:init`），与仓库其他 skill（`/just-stupid:mode`）一致。

## 目录组成

```text
tapd-qa-submit/
├── SKILL.md                     # AI 规则：触发词/模式判定/取值口径/渲染/草稿箱/init
├── templates/
│   ├── qa-submit.html           # 16 行表格骨架（只取 <table>）
│   └── mail.json.example        # 邮箱凭据模板
└── scripts/
    ├── init.py                  # 配置自检与引导（标准库；只读，不输出凭据）
    ├── copy-table.ps1           # 历史能力：表格 → 剪贴板（默认不执行）
    └── mail.py                  # 表格 → 阿里邮箱（默认草稿；--send 才发信）
```

## 依赖

| 依赖 | 用途 | 是否必须 |
|---|---|---|
| CodeBuddy（或同类支持 skill 的工具） | 触发与执行 | 必须 |
| TAPD MCP Server | 读需求 / 子需求 | 必须（读不到时可降级为按贴的内容填表） |
| Python 3.9+ | 写草稿箱 / 发信 / init 自检 | 写草稿、发信必须；init 无 Python 时手工检查 |
| uv（uvx） | 运行 `mcp-server-tapd` | 配 TAPD MCP 时需要 |

脚本只用标准库，**不需要 `pip install` 或 `npm install`**。

## 同事安装（3 步）

1. 装 skill（一条命令，只装这一个，不会装仓库里其他技能）：

   ```bash
   npx skills add HF-code/skills --skill tapd-qa-submit -a codebuddy -g -y
   ```

2. 配 TAPD MCP（用**自己的** TAPD 账号，与分享者无关）：在 `%USERPROFILE%\.codebuddy\mcp.json` 的 `mcpServers` 里加 `TAPD MCP Server`（`command: uvx`、`args: ["mcp-server-tapd"]`，env 填自己的 `TAPD_ACCESS_TOKEN` = TAPD → 我的设置 → 个人访问令牌）。需先装 uv。

3. 配邮箱凭据：不用自己找路径，重启 IDE 后直接输入：

   ```text
   /tapd-qa-submit:init
   ```

   或说「初始化提测配置」。它会自动生成 `%USERPROFILE%\.tapd-qa-submit\mail.json` 模板，并告诉你文件位置和还差的字段：`user`（完整邮箱）、`password`（阿里邮箱「客户端安全密码/授权码」，不是登录密码）；`to` / `cc` 模板已按默认部门填好。填完重启 IDE / 重开会话即可。

## 自检

```powershell
python scripts\init.py                      # 环境 + 凭据 + MCP 配置自检，给填写指引
python scripts\mail.py --html <临时表格.html> --subject "提测-【xxx】" --dry-run   # 只打印 MIME，不进邮箱
```

## 分享给同事

- 已发布到 `https://github.com/HF-code/skills`（仓库是多技能合集，安装时务必带 `--skill tapd-qa-submit`）。
- **不要**打包 `%USERPROFILE%\.tapd-qa-submit\mail.json` —— 那是个人邮箱凭据；TAPD 令牌也各人配自己的。
- 邮箱凭据、TAPD 授权都在各自用户目录，skill 目录本身不含任何密钥。

## 安全约定

- 凭据仅在 `%USERPROFILE%\.tapd-qa-submit\mail.json`，不进仓库、不进对话、不回显。
- 默认只写草稿，**不会自动发出**；只有 send 模式（关键词/`:send`）且校验通过才发。
- 不推剪贴板、不落 HTML 备份：表格 HTML 只在临时目录存在，发完即删；剪贴板由用户自行控制。
