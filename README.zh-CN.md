# Agent Skills · 个人技能仓库

<div align="center">

[English](README.md) | 🌐 **简体中文**

</div>

个人维护的 Agent Skills 集合，遵循 [Anthropic Agent Skills](https://www.anthropic.com/engineering/built-agent-skills) 规范，clone 后可直接放入 Claude Code、CodeBuddy 等工具使用。

**双语设计**：AI 实际加载的 `SKILL.md` 用英文撰写（指令干净无歧义），但其 `description` 保持中英双语（AI 靠它判断触发时机，双语才能让中英文用户都稳定命中）。另附一份中文对照 `SKILL.zh.md`，**仅供人阅读理解**，加载器不会读取。

## 技能列表

| 目录 | 名称 | 说明 | 触发示例 |
| --- | --- | --- | --- |
| [`just-stupid/`](just-stupid/) | 大白话讲解 / Plain-Language Explainer | 把用户当零基础新人讲解：术语零裸奔、多用生活化类比、先结论后细节、讲完必确认。支持单次 / 持续 / 关闭三种形态。 | "小白，听不懂"、"解释一下上一条"、"ELI5"、"explain like I'm five"、`/just-stupid[:mode\|:off]` |
| [`autonomous-game-builder/`](autonomous-game-builder/) | 自主游戏开发 / Autonomous Game Builder | 把一句"游戏类型 + 大致玩法"自动扩写为完整制作规格，并在同一次任务里完成原创设计、编码、运行、调试与验收。按模块推进并写进度状态，长任务被截断后可续跑而非重来。 | "做个游戏"、"做一个塔防 / Roguelike / FPS"、"只有大概玩法，剩下的你决定"、"不要追问，做好给我体验"、"don't ask, just build it" |
| [`tapd-qa-submit/`](tapd-qa-submit/) | 提测文案生成 / QA-Submit Copy Generator | 读取 TAPD 需求及其子需求，按固定 16 行两列表格（需求方/需求名称/提测日期/开发分支 dev/提测分支 test/是否自测通过/接口文档·hosts·数据库·crontab·nginx 全为无/实现功能/开发备注/开发人员按前后端拆分/是否已实现全部需求/需求文档链接）生成提测文案：对话里打印 Markdown 表格，默认写入阿里邮箱草稿箱（收件人/抄送按本地配置预填）；仅 `/tapd-qa-submit:send` 才直接发送（SMTP）。会话里已在做某需求时无需再给链接，自动定位该 TAPD 需求。 | "提测"、"生成提测内容"、"提测邮件"、"提测单"、"qa submit" |
| [`data-testid-remediation/`](data-testid-remediation/) | data-testid 整改 / Data-Testid Remediation | 为交互控件补充并规范化稳定的 `data-testid`（自动化/测试采集用）：统一 `{模块}-{语义}-{类型}` 命名、公共组件用 `testId` prop 传递、按 Vue 2 / Vue 3 / React / 小程序分别给出写法与坑、提供运行时验收方法；知识按技术栈分文件沉淀，通用规则与重复项统一收到 `common.md`。 | "data-testid"、"data-testId"、"补元素定位属性"、"自动化采集"、"提测元素采集"、"testid 整改" |
| [`work-record-register/`](work-record-register/) | 工作记录登记 / Work-Record Register | 通过用户的 ego 浏览器在内网「工作记录」系统（http://192.168.80.62:8080/#/）登记需求发版记录：自动从会话上下文/TAPD 解析当前需求名称与链接，推断涉及的项目（`imliveweb` → `plug-ins`）与开发分支；**一个需求只登记一条记录，涉及多个项目/分支时在同一弹窗中用「添加项目分支」添加多行，不拆成多条需求**；版本默认「独立」，默认只向用户确认发版日期（请求中已给今天/明天/具体日期则直接使用），填写「登记需求」弹窗、保存并校验新记录。 | "登记需求"、"工作记录登记"、"帮我登记下这次需求"、"登记发版"、"record release"、`/work-record-register` |

## 目录结构

```text
skills/
├── README.md              # 英文（默认），顶部可切换 中文
├── README.zh-CN.md        # 简体中文版
├── skills.json            # 链接登记表 —— `synced` 由本仓库维护，`ignored` 不碰
├── scripts/
│   └── skill-sync.ps1     # 基于 junction 与 CodeBuddy skills 目录双向同步
├── just-stupid/
│   ├── SKILL.md           # 英文主文件 —— 加载器唯一读取的文件
│   ├── README.md          # 英文版安装/使用说明
│   ├── README.zh-CN.md    # 简体中文版安装/使用说明
│   └── LICENSE.txt        # Apache 2.0
└── autonomous-game-builder/
    ├── SKILL.md           # 主文件 —— 加载器唯一读取的文件
    └── references/        # 按需读取的深度参考：
                           #   制作规格 / 品类打法 / 断点续跑 / 验证
```

- 每个技能一个目录，目录名 = 技能名（小写连字符）。
- 技能加载器只读一个文件：`SKILL.md`。官方**没有 EN/CH 双文件自动切换机制**，所以每个技能以英文 `SKILL.md` 为唯一权威，中英双语 README 仅供人阅读。
- frontmatter 的 `description` 相当于触发索引，必须保持**中英双语**，新增/修改技能时别把它改回单语。

## 与 CodeBuddy 本地双向同步（Windows）

本仓库同时作为 CodeBuddy 加载的技能的唯一真源。不再复制目录：每个已登记的技能在
`%USERPROFILE%\.codebuddy\skills` 下只是一个 NTFS **目录联接（junction）**，两边指向同一份文件，
所以不存在"同步"这一步，也不会出现两边版本不一致。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 status   # 已登记技能的链接状态
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 scan     # 分类列出 skills 目录下的所有文件夹
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 link     # 补齐缺失的链接
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 adopt <name>   # 把手写的历史技能搬进仓库
```

`skills.json` 是登记表：`synced` 是本仓库维护的技能，`ignored` 是 CodeBuddy 自带 / 插件市场安装的技能
（脚本不会去链接、移动或删除它们）。

## 安装

用 [`skills`](https://skills.sh) CLI 一行安装（直接从本仓库拉取并放进对应 Agent 的 skills 目录）：

```bash
npx skills add HF-code/skills --list                      # 查看本仓库有哪些技能
npx skills add HF-code/skills --skill tapd-qa-submit -g   # 安装单个技能（-g 为用户级，去掉为当前项目级）
npx skills add HF-code/skills --skill '*' -g              # 安装全部技能
```

或克隆仓库后手动复制：把需要的技能目录复制到对应工具的 skills 目录即可（每个技能相互独立，可只装一个，也可全装）。

### Claude Code（macOS / Linux）

```bash
git clone <repo-url> && cd skills
mkdir -p ~/.claude/skills
cp -r just-stupid ~/.claude/skills/
```

### Claude Code（Windows PowerShell）

```powershell
git clone <repo-url>; cd skills
New-Item -ItemType Directory -Force "$HOME\.claude\skills"
Copy-Item -Recurse .\just-stupid "$HOME\.claude\skills\"
```

### 其他工具（CodeBuddy、Cursor 等）

机制相同：放入各工具文档指定的 skills 目录即可，路径略有差异。

## 新增技能

```text
<skill-name>/SKILL.md   # frontmatter 必填 name + description，正文写行为规则
```

建议：

- `description` 写成"场景触发词 + 中英双语"，命中率最高——中文用户用中文场景词触发，英文用户用 "ELI5"、"beginner" 等触发。
- 正文用英文维护（唯一权威源）；可选再加一份 `SKILL.zh.md` 中文参考译文，保留其头部"仅供参考、不会被加载"的说明。
- 欢迎通过 Issue / PR 交流补充。

## License

如无特殊说明默认 MIT，具体见各技能目录。
