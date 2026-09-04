# Just Stupid · 小白友好讲解

<div align="center">

[English](README.md) | 🌐 **简体中文**

</div>

让 AI 用大白话给你讲明白任何东西。你自称"小白/新手/听不懂"、或要求像给小孩讲一样解释时，它会把概念、报错、代码按"零基础大一新生"的水平重讲一遍：术语零裸奔、生活化类比、先结论后细节、讲完必确认听懂。

## 安装

把 `just-stupid` 整个目录放进你 agent 工具的 skills 目录，重启会话即可：

| 工具 | 路径 |
| --- | --- |
| Claude Code | `~/.claude/skills/just-stupid/` |
| CodeBuddy | 各工具文档指定的 skills 目录 |
| 其他支持 SKILL.md 的工具 | 各自的 skills 目录 |

技能本质就是一个 `SKILL.md` 文件，无依赖、无需构建。

## 怎么用

| 形态 | 触发方式 | 效果 |
| --- | --- | --- |
| 单次讲解（默认） | `/just-stupid`、`/just-stupid:last`，或直接说"听不懂，解释一下" | 只把当前问题/上一条回答用大白话重讲一遍，讲完即止 |
| 持续模式 | `/just-stupid:mode`，或说"以后都用大白话讲" | 本次会话内所有解释都用大白话 |
| 关闭 | `/just-stupid:off`，或说"恢复正常" | 恢复默认讲解风格 |

## 讲解原则

- **术语零裸奔**：专业词第一次出现就当场用大白话解释，或直接换成日常用语
- **生活化类比**：组件是乐高、缓存是把常翻的书放桌上、灰度发布是新菜先给一桌客人试吃
- **先结论后细节**：一句话结论 → 用类比讲原理 → 接下来怎么做
- **讲完必确认**：结尾问"能听懂吗"；没听懂就换个新类比重讲，绝不说"这个很简单"
- **语言跟随用户**：中文提问中文讲、英文提问英文讲，自动切换

## 文件说明

```text
just-stupid/
├── SKILL.md           # 英文主文件 —— 加载器唯一读取的文件
├── README.md          # 英文版说明
├── README.zh-CN.md    # 本文件
└── LICENSE.txt        # Apache License 2.0
```

> 说明：规则正文用英文维护（唯一权威源），`SKILL.md` 顶部注记了"不会加载 README"，所以中英双语说明只给人看，不影响 AI 行为。

## 许可证

[Apache License 2.0](LICENSE.txt)。收录于 [HF-code/skills](https://github.com/HF-code/skills) 仓库。
