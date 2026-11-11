# Agent Skills · Personal Collection

<div align="center">

🌐 **English** | [简体中文](README.zh-CN.md)

</div>

A personal collection of reusable agent skills following the [Anthropic Agent Skills](https://www.anthropic.com/engineering/built-agent-skills) spec — clone and drop them into Claude Code, CodeBuddy, or similar tools.

**Bilingual design**: the file the AI actually loads (`SKILL.md`) is written in English for clean, unambiguous instructions, while its `description` stays bilingual (中文 + English) so that both Chinese- and English-speaking users trigger it reliably. A Chinese copy (`SKILL.zh.md`) is provided alongside purely for human readers to understand — loaders ignore it.

## Skills

| Directory | Name | What it does | Trigger examples |
| --- | --- | --- | --- |
| [`just-stupid/`](just-stupid/) | Plain-Language Explainer (大白话讲解) | Explains things to you like you're a total beginner: zero jargon, everyday analogies, conclusion-first layering, always confirms you understood. Modes: one-shot / persistent / off. | "小白，听不懂"、"解释一下上一条"、"ELI5"、"explain like I'm five"、`/just-stupid[:mode\|:off]` |
| [`autonomous-game-builder/`](autonomous-game-builder/) | Autonomous Game Builder (自主游戏开发) | Expands a rough "genre + rough gameplay" seed into a full production spec, then designs, codes, runs, debugs and verifies a playable game in the same task. Module-by-module build with a progress state file, so long runs survive truncation and resume instead of restarting. | "做个游戏"、"做一个塔防 / Roguelike / FPS"、"只有大概玩法，剩下的你决定"、"不要追问，做好给我体验"、"don't ask, just build it" |

## Structure

```text
skills/
├── README.md              # English (default) — switch to 中文 at the top
├── README.zh-CN.md        # 简体中文版
├── just-stupid/
│   ├── SKILL.md           # English master file — the ONLY file loaders read
│   ├── README.md          # install & usage guide (English)
│   ├── README.zh-CN.md    # 简体中文版说明
│   └── LICENSE.txt        # Apache 2.0
└── autonomous-game-builder/
    ├── SKILL.md           # master file — the ONLY file loaders read
    └── references/        # deep references read on demand:
                           #   production-brief / genre-playbooks
                           #   continuation / verification
```

- One folder per skill; folder name = skill name (lowercase-hyphenated).
- Skill loaders read exactly one file: `SKILL.md`. There is **no official EN/CH dual-file switching** mechanism — that's why each skill has a single English `SKILL.md` as the source of truth, with bilingual READMEs alongside purely for human readers.
- The frontmatter `description` doubles as the trigger index, so it is kept **bilingual** to cover users of both languages. Keep it that way when adding or editing skills.

## Install

Clone the repo, then copy the skill folders you need into your tool's skills directory (each skill is self-contained — install one or all).

### Claude Code (macOS / Linux)

```bash
git clone <repo-url> && cd skills
mkdir -p ~/.claude/skills
cp -r just-stupid ~/.claude/skills/
```

### Claude Code (Windows PowerShell)

```powershell
git clone <repo-url>; cd skills
New-Item -ItemType Directory -Force "$HOME\.claude\skills"
Copy-Item -Recurse .\just-stupid "$HOME\.claude\skills\"
```

### Other tools (CodeBuddy, Cursor, etc.)

Same mechanism — put the folder into the skills directory your tool documents (paths vary).

## Adding a Skill

```text
<skill-name>/SKILL.md   # frontmatter requires name + description; body holds the behavior rules
```

Tips:

- Write `description` as "scenario triggers + bilingual text" for the best hit rate — Chinese triggers for Chinese users, English ones ("ELI5", "beginner", ...) for everyone else.
- Keep the body in English (single source of truth). Optionally add `SKILL.zh.md` as a Chinese reference copy for human readers; keep its header note explaining it is not loaded.
- Contributions and ideas via Issues / PRs are welcome.

## License

MIT unless stated otherwise in the individual folder.
