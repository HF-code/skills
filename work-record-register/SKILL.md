---
name: work-record-register
description: '工作记录登记技能。用户说"登记需求"、"登记工作记录"、"工作记录登记"、"帮我登记下这次需求"、"登记发版"、"登记一下"、"record release"、"/work-record-register"时使用：通过 ego 浏览器操作已打开的工作记录页面（http://192.168.80.62:8080/#/）新增登记需求。在会话中自动从上下文/TAPD 解析本次需求名称与链接，自动推断涉及的项目与开发分支；一个需求涉及多个项目/分支时仍只登记一条需求，在同一个弹窗内添加多行项目/分支（绝不拆成多条需求）。版本默认"独立"（明确说大版才选大版）；只有发版日期需要向用户确认（请求中已给今天/明天/具体日期则直接换算）。完成保存并校验记录已新增。English: Register a requirement/release record in the internal Work Records page (http://192.168.80.62:8080/#/) through the user\'s ego browser. Infers requirement name + TAPD URL and all involved projects/branches from session context; one requirement is always ONE record with multiple project/branch rows inside the same modal (never multiple records for multiple projects); defaults version to 独立; asks the user only for the release date unless already given; fills and saves the 登记需求 modal and verifies the new record.'
---

# Work-Record Register (工作记录登记)

## Goal

Create **one** record in the internal **工作记录** app (`http://192.168.80.62:8080/#/`) for the requirement currently being worked on in this session. Work autonomously: derive requirement, version and **all** involved project/branch pairs from context, and **ask the user only for the release date** (if it was not already given). Do not touch TAPD, other records, or build/MR actions.

**Cardinality rule: one requirement = exactly one record.** If the requirement touches multiple projects/repos/branches, register them as multiple rows in the **same** `登记需求` modal via `添加项目分支` and save once. Never submit one record per project and never split a multi-project requirement into multiple records.

## Inputs & automatic resolution

Resolve in this order; ask only if a value truly cannot be derived.

1. **需求名称 + TAPD 链接**
   - Prefer the specific TAPD story being handled in this conversation: the story/sub-story id/URL mentioned, created, read, or worked on most recently (do **not** substitute an umbrella parent story when the session worked on a child story).
   - URL format: `https://www.tapd.cn/tapd_fe/38260062/story/detail/<story_id>` (workspace `38260062`).
   - Use the TAPD story title verbatim as `需求名称` (keep existing punctuation/brackets; do not add `【】` yourself).
   - If only a title/partial clue exists, look it up via TAPD MCP (`get_stories_or_tasks`, workspace `38260062`) and use the unique match. If still ambiguous, ask.
2. **项目 + 开发分支（可多个，同一需求一条记录多行）**
   - Collect **every** repo/project + feature branch pair involved in this requirement across the whole conversation/workspace: e.g. one requirement changed both `userlive` and `vzanlivemobile`, so the record must contain **two** project rows (`userlive` + its branch, `vzanlivemobile` + its branch). Do not register only the first/primary project; do not create separate records for the others.
   - Project selector exact option title `<key>（<desc>）`; known mapping (verified against the page's project list):
     - `imliveweb` → `plug-ins（plug-ins）`  ← important: folder is `imliveweb`, UI project is `plug-ins`
     - `userlive` → `userlive（直播B端管理后台）`
     - `vzanlivemobile` → `vzanlivemobile（新微信端h5）`
     - `livepage` → `livepage（livepage）`
     - `marketing_admin` → `yingxiao-pc（营销-前端PC端后台）`
     - `marketing_clinet` → `yingxiao-wx-front（营销-前端wx）`
     - `data_admin` → `data_admin（教培业务数据平台）`
     - `select_admin` → `select_admin（选品平台PC版）`
     - `store_mobile` → `store_mobile（大健康-门店管理平台H5端）`
     - `store_admin` → `store_admin（PC版店长后台）`
   - For other repos: open the project dropdown and search by repo/folder/path name; use a unique exact match. Existing work-record entries for the same TAPD story also reveal projects/branches. If still unresolved, ask (bundle with date question).
   - Branch per project: use the feature branch of the work done for that repo — branch created/pushed in the session, or `git branch --show-current` of that repo/worktree (`git -C <worktree> branch --show-current`). Strip `origin/`. If that returns a base branch (`master`, `dev`, `pre`, `test`, `prod*`, `docs`) check session/worktree context for its feature branch; never blindly register a base branch. Ask only if a feature branch cannot be determined.
   - Deduplicate exact identical project+branch pairs; keep all distinct pairs (order: conversation/module order).
3. **版本**
   - Default: `独立`.
   - Use `大版` only when the user or conversation explicitly says `大版`/大版本.
4. **备注**
   - Leave empty unless the user explicitly provides a remark.
5. **发版日期** — the only field to confirm with the user
   - If the user already provided a date in the request (`今天`, `明天`, `后天`, `YYYY-MM-DD`, `M月D日`), compute the exact date from **today's local date** and use it (confirm wording in final report).
   - If no date is given, ask one concise question before saving: `发版日期用哪天？（今天是 YYYY-MM-DD）`.
   - Date picker value format: `YYYY-MM-DD`. Vague dates (`下周`, `月底`) must be clarified to an exact date.

## Preconditions

- Use the user's ego browser (`egobrowser` skill): find the open user-owned space/window containing the **工作记录** tab (`http://192.168.80.62:8080/#/`), claim it for the run, and return it to the user when done. If no such tab exists, open `http://192.168.80.62:8080/#/` in the ego browser; if login is required, hand off to the user.
- Existing record check: if an `<a>` with the same TAPD story URL already exists on the page, do **not** silently create a duplicate — tell the user it is already registered (include what you found) and ask whether to add another. (Overrides via config `allowDuplicate` only when user explicitly confirms.)

## Procedure

Use the helper script `scripts/register.js` (recommended), or follow `references/ego-ui-flow.md` manually.

1. Build a temporary JSON config in the system temp dir (delete it afterwards). `projects` is always an array — one entry per project/branch involved:
   ```json
   {
     "name": "<TAPD story title>",
     "tapdUrl": "https://www.tapd.cn/tapd_fe/38260062/story/detail/<story_id>",
     "releaseDate": "YYYY-MM-DD",
     "version": "独立",
     "projects": [
       {
         "projectKeyword": "plug-ins",
         "projectTitle": "plug-ins（plug-ins）",
         "branch": "<feature branch>"
       }
     ],
     "remark": ""
   }
   ```
   Multi-project example: add `{ "projectKeyword": "userlive", "projectTitle": "userlive（直播B端管理后台）", "branch": "..." }` and `{ "projectKeyword": "vzanlivemobile", "projectTitle": "vzanlivemobile（新微信端h5）", "branch": "..." }` as additional items of the **same** `projects` array — still one record, one script run. (Legacy single fields `projectKeyword`/`projectTitle`/`branch` are accepted only as a 1-row fallback.)
2. Run the helper once per requirement inside the user's ego browser (ego-browser strips env vars, so inject the JSON config as a global):
   ```bash
   ego-browser nodejs -e "globalThis.__WORK_RECORD_CONFIG = $(cat /path/to/config.json); $(cat <skill-dir>/scripts/register.js)"
   ```
   If heredoc is needed, paste `globalThis.__WORK_RECORD_CONFIG = { ... };` followed by the file contents into `ego-browser nodejs <<'EOF' ... EOF`. The script adds rows via `添加项目分支`, fills each project select + branch input, verifies row count, and saves once. Set `"dryRun": true` to fill the form without saving; `"allowDuplicate": true` only when the user explicitly asked to add another record. The script prints a JSON result. **Never call the script once per project for the same requirement.**
3. If scripting is unavailable, follow `references/ego-ui-flow.md` with ego-browser page APIs (add rows with `添加项目分支`).
4. Verification before reporting (required):
   - Success toast `登记成功`, modal closed.
   - Record count increased (e.g. `共 56 条` → `共 57 条`) and **one** `<a>` whose `href` contains the TAPD story URL exists; scroll it into view. If multiple records with the same TAPD URL appear, stop and report the duplication (do not add more).
   - Report concise result: 需求名称 / TAPD 链接 / 发版日期 / 版本 / 所有 项目+分支 pairs / 备注(空), and that it was saved. Do not call TAPD updates.

## Hard rules

- **One requirement = one record.** Multiple projects/branches go into multiple `项目 / 分支` rows of the **same** `登记需求` modal (via `添加项目分支`); save once. Never submit one record per project, and never split a multi-project requirement into separate registrations.
- Only the **release date** is asked of the user by default; never ask for confirmation of name/project(s)/branch(es)/version already derivable from context. If several fields are genuinely unresolvable, ask them together in one message (including the date).
- Never invent requirement names, TAPD links, branches, dates, or remarks; never drop a project/branch that was touched by the requirement.
- Version default is `独立`; do not pick `大版` without explicit context.
- For `imliveweb` the project option is `plug-ins（plug-ins）` — never try to find `imliveweb` in the project dropdown.
- Do not click `构建` / `提交MR` / delete records; only create the requested record.
- Always delete any temp config file and leave the user's browser window open on the saved record (finish/release the task space without closing user tabs).
