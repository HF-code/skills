# Just Stupid — Plain-Language Explainer

<div align="center">

🌐 **English** | [简体中文](README.zh-CN.md)

</div>

Make the AI explain anything to you in plain words. It triggers when you call yourself a beginner or ask for a simple explanation, and it re-explains concepts, errors, or code as if you were a freshman on day one: zero jargon, everyday analogies, conclusion first, and it always checks that you understood.

## Quick start

Drop the `just-stupid` folder into your agent tool's skills directory, then restart the session:

| Tool | Path |
| --- | --- |
| Claude Code | `~/.claude/skills/just-stupid/` |
| CodeBuddy | the skills directory documented in your tool's docs |
| Other tools supporting SKILL.md | their respective skills directory |

The skill is a single `SKILL.md` file — no dependencies, nothing to build.

## Usage

| Mode | Trigger | Effect |
| --- | --- | --- |
| One-shot (default) | `/just-stupid`, `/just-stupid:last`, or just say "I don't understand" | Re-explains the current question or the previous answer in plain words, then stops |
| Persistent | `/just-stupid:mode`, or "use plain language from now on" | Every explanation in this session stays in plain language |
| Off | `/just-stupid:off`, or "go back to normal" | Restores the default explaining style |

## How it explains

- **Zero unexplained jargon** — the first time a term appears, it gets a one-sentence plain-language definition or is replaced by everyday words
- **Everyday analogies** — a component is LEGO; cache is keeping the cookbook on the counter; a canary release is a new dish tried on a few tables first
- **Conclusion first** — one-sentence takeaway → why it works (via analogy) → what to do next
- **Always confirms** — it ends with "does that make sense?", and if it didn't, it re-explains with a brand-new analogy; it never says "this is simple"
- **Follows your language** — ask in Chinese, get Chinese; ask in English, get English

## Files

```text
just-stupid/
├── SKILL.md           # English master file — the ONLY file loaders read
├── README.md          # this file
├── README.zh-CN.md    # 简体中文版
└── LICENSE.txt        # Apache License 2.0
```

## License

[Apache License 2.0](LICENSE.txt). Part of [HF-code/skills](https://github.com/HF-code/skills).
