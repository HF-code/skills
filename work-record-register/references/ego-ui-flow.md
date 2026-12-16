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

Click `登记需求` (`button:has-text("登记需求")` or snapshot button `登记需求`) → modal `.ant-modal` with:

| Field | Control | Action |
|---|---|---|
| 需求名称 * | `#name` (placeholder `请输入需求名称`) | `page.fill("#name", name)` |
| TAPD 链接 * | `#tapdUrl` | `page.fill("#tapdUrl", "https://www.tapd.cn/tapd_fe/38260062/story/detail/<id>")` |
| 发版日期 | `#releaseDate` (placeholder `可留空`) | `page.fill("#releaseDate", "YYYY-MM-DD")` then `page.keyboard.press("Enter")` |
| 版本 * | readonly `#version` inside `.ant-select` (options: `大版`, `独立`) | click **center of closest `.ant-select` rect** with `page.mouse.click(x, y)` → dropdown `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option[title="独立"]` |
| 备注 | `#remark` | optional; leave blank unless user gave a remark |
| 项目 | `.ant-modal .ant-select` containing `选择项目` | click select rect → `page.keyboard.type("plug-ins")` etc. → click visible option `.ant-select-item-option[title="plug-ins（plug-ins）"]` |
| 开发分支 | `.ant-modal input[placeholder^="开发分支"]` | `page.fill(..., branch)` |
| 保存 | `.ant-modal .ant-btn-primary` | click; wait ~1.2s |

Pitfalls learned:
- Clicking the hidden `#version`/search input directly fails (`opacity: 0` / pointer interception); compute the `.ant-select` bounding rect in `page.evaluate` and use `page.mouse.click(centerX, centerY)`.
- After opening the project select, type into the focused `#rc_select_*` search input to filter; read visible options from `.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option`.
- Project list is long/virtualized; search instead of scrolling. `imliveweb` is registered as **`plug-ins（plug-ins）`**.
- Date field must commit with `Enter`; verify its `.value`.
- `.ant-modal .ant-select` texts after selection read `独立` and `plug-ins（plug-ins）`.

## 3. Verify

- Toast `.ant-message-notice-content` contains `登记成功`; `.ant-modal` gone.
- Count text (`共 N 条`) increased by 1; an `<a href=".../story/detail/<id>">` exists and sits under the release-date group; `scrollIntoView({ block: "center" })`.
- Report summary and release `task.finish({ keep: [] })`; delete temp config file.
