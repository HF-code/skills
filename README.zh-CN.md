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

## 目录结构

```text
skills/
├── README.md              # 英文（默认），顶部可切换 中文
├── README.zh-CN.md        # 简体中文版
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

## 安装

克隆仓库后，把需要的技能目录复制到对应工具的 skills 目录即可（每个技能相互独立，可只装一个，也可全装）。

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
