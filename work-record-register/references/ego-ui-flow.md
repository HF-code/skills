# Ego browser UI flow — 工作记录登记

System: `http://192.168.80.62:8080/#/` (title 工作记录, Ant Design). Logged-in user in the user's ego browser profile; page has button `登记需求`.

## 1. Claim/view the user's window

```js
const spaces = await listTaskSpaces();
// pick user-owned space whose recentTabTitles includes 工作记录
const task = await claimTaskSpace(space.id);
const tabs = await task.tabs();
const tab = tabs.find(t => (t.url || "").includes("192.168.80.62:8080"))
  || tabs.find(t => t.title === "工作记录") || tabs.find(t => t.active);
const page = tab.label ? task.page(tab.label) : await task.adopt(tab.page);
```
If no tab exists, use `taskSpace("work-record-register")`, `const page = task.page("p1"); await page.goto("http://192.168.80.62:8080/#/")`. Finish/release the space with `task.finish({ keep: [] })` when done (user-created tabs stay open).

## 2. Modal controls (Antd)

Click `登记需求` (`button:has-text("登记需求")` or snapshot button `登记需求`) → modal `.ant-modal` with one record form. **All projects/branches for one requirement go into this single modal** — use `添加项目分支` to add rows, then save once.

| Field | Control | Action |
|---|---|---|
| 需求名称 * | `#name` (placeholder `请输入需求名称`) | `page.fill("#name", name)` |
| TAPD 链接 * | `#tapdUrl` | `page.fill("#tapdUrl", "https://www.tapd.cn/tapd_fe/38260062/story/detail/<id>")` |
| 发版日期 | `#releaseDate` (placeholder `可留空`) | `page.fill("#releaseDate", "YYYY-MM-DD")` then `page.keyboard.press("Enter")` |
| 版本 * | readonly `#version` inside `.ant-select` (options: `大版`, `独立`) | click **center of closest `.ant-select` rect** with `page.mouse.click(x, y)` → dropdown `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option[title="独立"]` |
| 备注 | `#remark` | optional; leave blank unless user gave a remark |
| 项目 (row i) | `.ant-modal .ant-select` index `i + 1` (index 0 is 版本; project rows start at index 1) | click select rect → `page.keyboard.type("plug-ins")` etc. → click visible `.ant-select-item-option[title="plug-ins（plug-ins）"]` |
| 开发分支 (row i) | `.ant-modal input[placeholder^="开发分支"] >> nth=i` | `page.fill(..., branch)` |
| 添加项目分支 | `button:has-text("添加项目分支")` | click `projects.length - 1` times (fresh modal has 1 row); waits ~250ms; confirm the number of branch inputs equals `projects.length` |
| 删除行 | per-row empty icon button (minus) | not needed on a fresh modal; do not save if row count is wrong |
| 保存 | `.ant-modal .ant-btn-primary` | click once; wait ~1.2s |

Multi-project row layout (verified):
- Fresh modal: 2 `.ant-select` controls total — index 0 = `版本`, index 1 = first `项目`; 1 `input[placeholder^="开发分支"]`.
- After clicking `添加项目分支` once: 3 `.ant-select` total (index 2 = second project select), 2 branch inputs; buttons gain one minus icon.
- Row order of `.ant-modal .ant-select` (slice from index 1) matches the order of `input[placeholder^="开发分支"]` inputs.
- Example 2-project config selects `plug-ins（plug-ins）` in row 0 and `userlive（直播B端管理后台）` in row 1, fills each row's branch, verifies both selects+branch inputs, then saves one record.

Pitfalls learned:
- Clicking the hidden `#version`/search input directly fails (`opacity: 0` / pointer interception); compute the `.ant-select` bounding rect in `page.evaluate` and use `page.mouse.click(centerX, centerY)`.
- After opening a project select, type into the focused `#rc_select_*` search input to filter; read visible options from `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option`.
- Project list is long/virtualized; search instead of scrolling. `imliveweb` is registered as **`plug-ins（plug-ins）`**.
- Date field must commit with `Enter`; verify its `.value`.
- Always verify the number of filled project rows equals the number of projects involved before saving. Never split a multi-project requirement into multiple records.

## 3. Verify

- Toast `.ant-message-notice-content` contains `登记成功`; `.ant-modal` gone.
- Count text (`共 N 条`) increased by 1; exactly **one** `<a href=".../story/detail/<id>">` exists and sits under the release-date group; `scrollIntoView({ block: "center" })`.
- Report summary (all project+branch pairs) and release `task.finish({ keep: [] })`; delete temp config file.
