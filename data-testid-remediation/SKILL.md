---
name: data-testid-remediation
description: "Add, normalise and audit stable `data-testid` attributes on interactive UI elements for frontend automation / QA element collection. Covers Vue 2, Vue 3, React, vanilla HTML and mini-program stacks, shared-component `testId` props, naming, placement, verification, and per-stack knowledge accumulation (shared rules stay in `references/common.md`, framework-only notes stay in their own stack file). Use when a TAPD story, QA request or review asks to 增加 data-testid / 补元素定位属性 / 便于自动化采集, or when fixing duplicate, dynamic or missing testids. When the user invokes this skill by name together with an app / repo / product end (e.g. 用 data-testid-remediation 整改 marketing_admin), treat it as a per-project remediation and finish by creating or updating the TAPD sub-story under story 1138260062001032125 — see `references/tapd-story.md`. 触发词：data-testid、data-testId、元素定位属性、自动化采集、补 testid、提测元素采集、testid 整改、按项目整改。"
---

# Data-Testid Remediation

## Contract (never violate)

1. The attribute is exactly `data-testid` (lowercase `d`, lowercase `t`). `data-testId`, `data-test-id` and `test-id` are wrong unless the target repo explicitly requires them.
2. Scope = interactive controls only: inputs, buttons, tabs, dropdowns, checkboxes/switches, table row actions, modal confirm/cancel, and anything clickable/typeable. Do not tag pure text, icons or decoration.
3. Naming = lowercase + hyphens, `{module}-{semantic}-{type}`; e.g. `login-account-input`, `login-submit-btn`, `login-agreement-checkbox`, `order-row-edit-btn`.
4. Reusable components must never hardcode one `testid`. Expose a `testId` prop (or framework equivalent); the business page passes the concrete value.
5. Row actions in a list may reuse the same `testid`; the row container distinguishes instances. Never use random values, timestamps, hashes, order IDs or other volatile data in a `testid`.
6. Bind the attribute on the real interactive node (the actual `input`, `button`, or clickable root), not on a wrapper that only contains it.
7. Do not change an existing `testid` when only copy or styling changes. Change it only when the business semantics change, and tell QA.
8. If the target repo has a stricter local convention (for example a `.codebuddy/rules/*元素定义规范*.mdc` file), that repo rule wins. Record the delta in `references/common.md` under `Repo-specific overrides` instead of editing this skill's contract.

## Per-project invocation

Naming this skill together with an app (`用 data-testid-remediation 整改 marketing_admin`, `用 data-testid-remediation 做门店系统 H5`) is a go signal. Run the whole flow end to end without asking for scope confirmation:

1. Map the app name to a repo directory. Ask only when two directories plausibly match the description.
2. The repo's own rule file (`.codebuddy/rules/*元素定义规范*.mdc`) outranks this skill's contract; read it first if present.
3. Do the work on a dedicated branch following the repo's existing branch convention; never commit to the release branch.
4. The turn is not finished until the TAPD sub-story is created or updated (see the last section).

## Workflow

1. **Identify the stack** from `package.json` / source extensions / project structure. Read the matching reference before editing:
   - `references/common.md` — always read; stack-agnostic rules and verification.
   - `references/vue2.md` — Vue 2 / Options API / Element UI / Vant 2.
   - `references/vue3.md` — Vue 3 `<script setup>` / Composition API.
   - `references/react.md` — React / JSX / Testing Library.
   - `references/miniprogram.md` — WeChat mini-program / WXML / native components.
   - `references/tapd-story.md` — TAPD sub-story archive template; read before the final step for any 微赞/星享 app.
   - Other stack: create `<stack>.md` in `references/` with the same one-line-header format, then apply the same workflow.
2. **Inventory**: list every interactive control in scope, its current `testid` (if any), and the proposed value. Check for existing duplicates, dynamic values and hardcoded testids inside shared components.
3. **Edit** with the framework pattern from the reference. Prefer adding the prop/attr at the component boundary once over patching every call site.
4. **Verify** using the checklist below. Never report done on static inspection alone when a browser/runtime check is available.
5. **Accumulate knowledge** (mandatory, see next section).
6. **Archive to TAPD** (mandatory for 微赞/星享 apps): create or update the per-app sub-story under story `1138260062001032125` in workspace `38260062`, using the five-section HTML format in `references/tapd-story.md`. Do it in the same turn as the code change, not "later".

## Verification checklist

- `document.querySelector('[data-testid="xxx"]')` resolves to the intended node; clicking/typing on it triggers the real behaviour.
- No proposed value contains a digit-only volatile segment, timestamp, hash or business ID.
- Shared components receive `testId` from callers; grep the component source for a hardcoded literal `data-testid="..."`.
- Names follow `{module}-{semantic}-{type}` and use only `[a-z0-9-]`.
- Copy/style-only changes did not rename an existing `testid`.

## Knowledge accumulation

The goal is one fact in one place. Three buckets only:

| Bucket | File | What goes there |
| --- | --- | --- |
| Shared | `references/common.md` | Rules true for every stack: naming, scope, verification, anti-patterns, repo overrides, decisions made once. |
| Stack-specific | `references/vue2.md`, `vue3.md`, `react.md`, `miniprogram.md`, ... | Syntax, prop plumbing, framework pitfalls that cannot be written without naming the framework. |
| Duplicate | **nowhere** | If a note applies to two or more stacks, promote it to `common.md` and leave only a one-line pointer in the stack files. |

Rules:

1. Before writing, grep all files in `references/` for the same rule. Identical knowledge must be merged into one section, never appended twice.
2. Use the upsert helper so headings are deduplicated and exact duplicates are rejected:

   ```bash
   python scripts/upsert_knowledge.py --list
   python scripts/upsert_knowledge.py --stack common --heading "Avoid volatile values" --text "Never embed timestamps or order IDs in a testid."
   python scripts/upsert_knowledge.py --stack vue3 --heading "defineProps with testId" --file ./note.md
   python scripts/upsert_knowledge.py --stack react --heading "Testing Library query" --text "..." --dry-run
   ```

   The script refuses to write a section whose body already exists verbatim in another file; move that insight to `common.md` instead. Re-running with the same heading and body is a no-op.
3. After each remediation, write at least one entry: a new stack-specific pattern/pitfall, or a `common.md` entry if the lesson was universal. If an existing section already covered it, write nothing and say so.
4. Keep stack references short and factual. Do not copy `common.md` content into them; link by heading name instead.

## TAPD archive (微赞 / 星享 apps)

The sub-story is the deliverable QA reads; a chat summary alone is not done.

| Item | Value |
| --- | --- |
| Workspace | `38260062` |
| Parent story | `1138260062001032125` — 微赞+星享 按项目，前端代码增加 data-testId |
| Child fields | `parent_id=1138260062001032125`, `workitem_type_id=1138260062001000132`, `category_id=1138260062001000315`, `owner` = parent owner |

1. One app = one child story, titled by product end (「营销后台」 for `marketing_admin`, 「门店系统H5端」 for `store_mobile`), never by repo folder or date.
2. Query children of the parent first; update an existing child instead of creating a duplicate.
3. Description = the five-section HTML template in `references/tapd-story.md` (一、项目定位 / 二、功能模块与页面清单 / 三、模块公共能力 / 四、data-testId 整改口径 / 五、当前进度), filled from this run's real evidence.
4. Skip only when the user explicitly says not to create the story; state the skip in the report.

## Output

Report: files changed, the testid values added/changed, verification result, the knowledge section written (or `already covered by <file>#<heading>`), and the TAPD sub-story link (or the parent link when the story was skipped).
