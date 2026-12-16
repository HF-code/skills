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
| [`tapd-qa-submit/`](tapd-qa-submit/) | QA-Submit Copy Generator (提测文案生成) | Reads a TAPD story + its sub-stories, then fills a fixed 16-row two-column QA-submit table (requester / story name / submit date / branch dev→test / self-tested / api-doc·hosts·db·crontab·nginx = 无 / features / note / developers split frontend-backend / story link) prints it as Markdown, and writes it as an Aliyun Mail draft (recipients/cc prefilled from local config); only an explicit `/tapd-qa-submit:send` actually sends it (SMTP). Resolves the story from conversation context when no TAPD link is given. | "提测"、"生成提测内容"、"提测邮件"、"提测单"、"qa submit" |
| [`data-testid-remediation/`](data-testid-remediation/) | Data-Testid Remediation (data-testid 整改) | Adds and normalises stable `data-testid` attributes on interactive controls for automation/QA collection: `{module}-{semantic}-{type}` naming, `testId` prop contract for shared components, framework-specific patterns (Vue 2 / Vue 3 / React / mini-program), runtime verification, and per-stack knowledge files where shared rules and duplicates are merged into `common.md`. | "data-testid"、"data-testId"、"补元素定位属性"、"自动化采集"、"提测元素采集"、"testid 整改" |
| [`work-record-register/`](work-record-register/) | Work-Record Register (工作记录登记) | Registers a release requirement record in the internal 工作记录 app (http://192.168.80.62:8080/#/) through the user's ego browser. Infers the current requirement name + TAPD URL, project(s) (`imliveweb` → `plug-ins`) and feature branch(es) from conversation context; **one requirement is always one record — multi-project requirements add multiple project/branch rows in the same modal via 添加项目分支**; defaults version to `独立`; asks the user only for the release date (or uses today/tomorrow/explicit date if already given); fills the 登记需求 modal, saves, and verifies the new record. | "登记需求"、"工作记录登记"、"帮我登记下这次需求"、"登记发版"、"record release"、`/work-record-register` |

## Structure

```text
skills/
├── README.md              # English (default) — switch to 中文 at the top
├── README.zh-CN.md        # 简体中文版
├── skills.json            # link registry — `synced` skills live here, `ignored` ones are left alone
├── scripts/
│   └── skill-sync.ps1     # junction-based local sync with the CodeBuddy skills dir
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

## Local sync with CodeBuddy (Windows)

This repo doubles as the single source of truth for the skills loaded by CodeBuddy. Instead of copying
folders around, every registered skill is exposed as an NTFS **directory junction** under
`%USERPROFILE%\.codebuddy\skills` — both paths resolve to the same files, so nothing to sync, nothing to drift.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 status   # link state of registered skills
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 scan     # classify every folder in the skills dir
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 link     # create missing junctions
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/skill-sync.ps1 adopt <name>   # move a hand-made skill into the repo
```

`skills.json` is the registry: `synced` lists the skills authored here, `ignored` lists the ones shipped by
CodeBuddy itself (built-in / marketplace / plugin packages) that the script must never link, move or delete.

## Install

One-line install with the [`skills`](https://skills.sh) CLI (fetches from this repo and drops the folder into your agent's skills directory):

```bash
npx skills add HF-code/skills --list                      # see the skills in this repo
npx skills add HF-code/skills --skill tapd-qa-submit -g   # install one skill user-wide (-g) or per project (omit -g)
npx skills add HF-code/skills --skill '*' -g              # install all skills
```

Or clone the repo and copy the folders you need into your tool's skills directory manually (each skill is self-contained — install one or all).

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
