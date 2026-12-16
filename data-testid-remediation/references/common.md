# Shared data-testid knowledge

## Classification rule

















Shared knowledge lives here. A note belongs in a stack file only when its wording must name the framework (for example `defineProps`, `v-for`, `useAttrs`, `WXML`). If the same note would be true in two stacks, promote it here and leave only a one-line pointer in the stack files. Use `scripts/upsert_knowledge.py`; it rejects verbatim duplicates across files.

















## Repo-specific overrides

















No overrides recorded yet. When a target repo has a stricter local rule (attribute spelling, prefix, component contract, QA tool selector), add one section here named `Override: <repo or rule file>` with the exact delta. Do not weaken the global contract in `SKILL.md`.

















## Anti-patterns seen in the wild

















- Hardcoding `data-testid="..."` inside a shared component: every instance then reports the same id and QA cannot distinguish them. Add a `testId` prop instead.
- Embedding volatile values (timestamps, hashes, order ids, random suffixes): the selector breaks on the next render or environment.
- Putting the attribute on a wrapping `div`/`span` while the real `input`/`button` is nested inside; the selector finds a node that has no click/type behaviour.
- Tagging decorative text/icons: inflates the inventory and makes the automation report noisy.
- Renaming a testid because the button label or colour changed: breaks existing automation for no functional reason.

















## Verification notes

















- Browser stacks: `document.querySelector('[data-testid="xxx"]')` must return the intended interactive node, and acting on that node must trigger the real handler.
- Attribute fallthrough is not guaranteed: some component layers need the attr bound explicitly on the root element. Always check the rendered DOM, not only the source template.
- If the target platform has no `document.querySelector` (mini-program, native container), use that platform's automation selector and record the exact query form in the stack reference.
















## Fixed option sets vs data rows
















A fixed, statically declared option set (tabs, segmented controls, radio-button groups) may append a 1-based index to a base id: `login-type-tab` becomes `login-type-tab-1`, `login-type-tab-2`. The list is defined in code, so the id never changes at runtime, and every option is a distinct control that QA must be able to target individually.

Data-driven rows must not do this: bind one literal id per action (`order-row-edit-btn`) and let the row container distinguish instances. `index` over API data shifts on sort, filter and pagination, which reintroduces the volatile-value anti-pattern.















## Programmatically opened modals















When modals are opened through a global service or a component registry (`$bus.emit("openPopup", { com: "StoreInfoEdit" })`), the call site cannot pass a per-instance prop. Give the modal fixed semantic ids (`store-info-save-btn`, `store-info-phone-input`) inside the component instead of forcing a `testId` prop through the registry: only one instance mounts at a time, so the id stays unambiguous. This is the documented exception to the "shared components must not hardcode" rule; record it in the repo overrides section.














## Attribute-absorbing widgets














Some UI-library controls swallow unknown attributes instead of forwarding them (Element Plus `date-picker`, Vant `field` internals). Before tagging a component, verify the attribute in the rendered DOM; if it is absent from every visible node, bind the id on the nearest element that contains exactly one such control and document a descendant selector for QA.

This is the only accepted “wrapper” case: the wrapper must not hold other controls, and the stack reference must state the exact query form (for example `[data-testid=x] input`). Never wrap a control that already forwards attributes correctly.













## Duplicate-id audit per route













After editing, run a duplicate scan on every touched route in the browser console / CDP `Runtime.evaluate`:

```js
const ids = [...document.querySelectorAll("[data-testid]")].map((el) => el.dataset.testid);
const dup = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
```

`dup` must be empty except for list row actions or row links that intentionally reuse one literal id (the row container distinguishes them). A duplicate between a shared filter bar and a page-level button is a real bug: rename one with a scope word (`-detail-export-btn`, `-trend-export-btn`).

Also check that the id survives on a page with data loaded: components behind `v-if="total > 0"` (pagination) or permission guards render no node until the condition is true.












## Override: agentadmin (微赞 Agent 控制台)












`agentadmin`（Vue 3 + Vite + Arco Design，Agent 控制台管理后台）没有 `.codebuddy/rules/*元素定义规范*.mdc`，本次按同组织其他 PC 后台（`marketing_admin`、`data_admin`）的既有词汇表执行，并回填到本仓库：

- 类型后缀固定为 `-btn / -input / -select / -switch / -checkbox / -radio / -picker / -pagination / -tab / -table`。此前 `memoryLibrary` 手写的 `-search-button` / `-reset-button` 已统一为 `-search-btn` / `-reset-btn`（同一业务语义，仅命名归一，已同步 QA）。
- 模块前缀按页面固定：`layout`、`agent`、`agent-detail`、`agent-form`、`agent-settings`、`agent-prompt`、`model`、`tool`、`mcp-tool`、`mcp-service`、`skill`、`skill-detail`、`skill-form`、`session-log`、`usage-stats`、`evaluation`、`memory-library`。
- 行操作统一 `-row-<action>-btn`（`agent-row-edit-btn`、`agent-row-delete-btn`），确认弹层用 `-<action>-confirm-btn` / `-<action>-cancel-btn`，避免与行按钮重名。
- 未被任何页面引用的组件不整改（本次 `EventMemoryTab.vue`、`McpToolJsonImportModal.vue`）。它们不参与渲染，加了 id 也无法被自动化验证；等真正挂载时再补。











## Verifying auth-gated pages with a probe entry











Admin SPAs often redirect to OAuth before any page renders, so `page.goto('/agent/manage')` never reaches the target route and a DOM check is impossible. Mount the real components in a throwaway probe instead of stubbing markup:

1. Create `probe/index.html` + `probe/main.ts` at the repo root (Vite serves any HTML entry), importing the actual page components.
2. Install what the app needs to render: `createPinia()`, and `createRouter({ history: createMemoryHistory() })` if components call `useRouter()`.
3. Intercept every non-local request in Playwright and answer with a success envelope, so lists render rows without a backend:

```js
await page.route('**/*', (route) => {
  const url = route.request().url()
  if (url.startsWith('http://127.0.0.1:PORT')) return route.fallback()   // probe assets
  if (url.includes('/agent_manage/admin/page')) return route.fulfill({ json: { code: 0, data: { total: 1, list: [row] } } })
  return route.fulfill({ json: { code: 0, data: {} } })
})
```

4. Assert each id resolves to the expected tag (`input` / `button` / `label` / `svg`), then click it and assert the follow-up node (opened modal, popconfirm buttons). Also run the duplicate scan on the whole mounted document.
5. Delete `probe/` afterwards.

Two caveats learned the hard way: without the app's response interceptor prerequisites a page can silently call logout and navigate away mid-test (mock every endpoint, not just the list one); and running the dev server rewrites tracked generated files (`auto-imports.d.ts`, `components.d.ts`) with different line endings — `git checkout --` them before committing.










## Group and tab containers










Bind one id on the group root (`el-radio-group`, `el-checkbox-group`, `el-tabs`) instead of inventing per-option ids when the options come from API data. QA selects the visible option with `[data-testid=x] .el-radio` / `.el-checkbox` / `.el-tabs__item` by label text. Per-option ids are only allowed for statically declared option sets (see Fixed option sets vs data rows). Tagging a single `el-radio` inside a tagged group is redundant and produces noise.









## Override: select_admin (选品后台)









`select_admin`（选品后台，Vue 3.4 + Vite + Element Plus）没有 `.codebuddy/rules/*元素定义规范*.mdc`，本次按营销后台/业务数据平台的词汇表执行并回填：

- 页面前缀按路由固定：`goods-list`、`goods-edit`、`goods-store`、`order-purchase`、`order-supply`、`order-enm`、`order-refund`、`order-import`、`order-import-aftersale`、`select-*`、`category-audit`、`account-*`、`bill-*`、`system-*`、`operation-*`、`assist-*`、`my-account-*`、`layout-*`、`login-*`。
- 类型后缀：`-btn`、`-input`、`-select`、`-cascader`、`-date-picker`、`-tabs`、`-table`、`-pagination`、`-checkbox`、`-radio`、`-switch`、`-upload`、`-link`；行操作 `-row-<action>-btn`。
- 表格统一用 `VTable` 的 `test-id` prop（41 处），不要直接写 `data-testid`。
- 单业务流弹窗（`PushSettingDialog`、`CancelPushDialog`、`RepushDialog`、`ForgetPassword`、`IdentifyAdress`、`signing`、`freePay`）只在一个入口挂载，使用固定语义 id（如 `order-import-push-setting-confirm-btn`）而不加 prop；跨页面复用的控件（`VTable`、`VUpload`、`PayPassword`、`CustomAutocomplete`、`CustomImage`、`richEditorSetup`、`FormRenderer`）必须走 `test-id` prop。
- `el-cascader` 与 `el-date-picker` 都不透传 `data-testid`，统一包 `<span style="display: contents">`；QA 取值 `[data-testid=x] .el-cascader` 或 `[data-testid=x] input`。
- 侧边栏菜单 id 由路由 path 派生（`layout-menu-goods-list`），不逐个写死。








## Backend-driven menu items







When a sidebar is rendered from an API (title/menuCode/url/subs), do not hardcode one id per Chinese label and do not use the row index. Derive the id from a stable business code:

- Prefer `menuCode` (`office_sign_in` -> `siderbar-menu-office-sign-in`).
- Fall back to the route URL with domain, `?query` and `#hash` stripped, so tenant ids and timestamps never enter the id.
- Keep one helper in the shared sidebar mixin and call it from every renderer (spread list, collapse list, common-function popup) so the same menu keeps the same id when the user switches sidebar mode.
- The same menu can render twice at once (sidebar + "common functions" popup). Give the popup a different prefix (`siderbar-common-function-item-<slug>`); otherwise `querySelector` resolves the wrong node and the duplicate scan fails.
- Group headers that only expand/collapse get a `<menu-id>-parent` id in the mode where they are clickable; non-clickable headers in spread mode get no id.
- Replace, do not keep beside, older constant ids such as `siderbar-spread-child-item`: they match every item and cannot be distinguished. Tell QA about the rename.






## State-variant branches share one id






A page often renders the same control from several exclusive branches (未开始/已结束/次数用完, 管理端/用户端, 旧模板/新模板). Give every branch the same semantic id: only one branch mounts at a time, so no duplicate reaches the DOM, and QA writes one selector for the control regardless of activity state. This is the intended exception to the duplicate-id audit; only split the id when two of the branches can render simultaneously (for example two always-visible 规则 buttons stacked in the same block — then use -top-btn / -bottom-btn).





## Dynamic form fields from API config





Signup forms, resumes and vote-entry forms render their fields from backend config, so no call site can pass a per-field prop. Bind one id per field type on the real input (signup-name-input, signup-phone-input, signup-textarea-input, signup-select-input) and let document order distinguish two fields of the same type; keep picker / upload / agreement / signature types separate. Do not interpolate the tenant-defined field name or the config index: both change per activity and turn the id volatile.




## Override: marketing_client (营销活动 H5)




Repo d:/projects/marketing_clinet (package name marketing_client): Vue 2.6 + Vant 2 + vue-router history base live/mk; no .codebuddy/rules element convention, so the parent TAPD story defines the vocabulary.
- Prefix per activity module: signup-, turntable-, scratch-, lottery-, award-user-, vote-, group-vote-, my-vote-, luckybag-, aggspread-, aggdownload-, article-, recruiting-, resume-, meeting-, pay-, address-, empower-, integral-, verify-.
- Type suffixes: -btn / -input / -select / -picker / -tab / -switch / -checkbox / -radio / -item / -link / -popup. Row actions reuse one literal id (vote-item-vote-btn, recruiting-item-deliver-btn); the list row (vote-item-card, recruiting-list-item) separates instances.
- Single-instance floating components may hardcode their id because they mount once per page and no call site passes a prop: GoBackBtn (common-back-live-btn), Vote share/signup/follow/complaint/event buttons (vote-share-entry, vote-signup-entry, vote-follow-btn, vote-complaint-entry, vote-event-detail-btn), privateDomainTraffic Entrance (private-domain-entry), technicalSupport, integralDialog, YiliDialog, vzan-address-new (address-*).
- Components that DO take a prop: Signup ImageUploader / FileUploader / VideoUploader / SelectAddress / ESignature read testId from the page and derive -view / -resign / -clear-btn / -confirm-btn.
- Vant 2 selectors QA needs: field -> [data-testid=x] input; search -> [data-testid=x] input; tabs -> [data-testid=x] .van-tab:nth-child(n); picker / area / datetime-picker -> [data-testid=x] .van-picker__confirm and .van-picker__cancel; uploader -> [data-testid=x] input[type=file]; action-sheet items are tagged directly.



## Override: livepage (直播页H5)



- Repo d:/projects/livepage (Vue 3 + Vant 3 + Vuex 4). Local rule .codebuddy/rules/WEB_元素定义规范.mdc and scripts/testid/ are stricter/more specific than this skill: use `node scripts/testid/add-testid.js --list=scripts/testid/targets/<module>.txt --no-shared --apply` then `node scripts/testid/check-testid.js --list=<same list>`.
- Names are derived from file/module + semantic + type, e.g. liveTab.vue -> live-tab-switch-tab-btn, inputBar.vue -> input-bar-message-textarea. Same-file v-if/v-else branches share one id; repeated non-exclusive controls get -2/-3 suffixes; list items keep one literal id.
- Vant 3 attrs: van-field data-testid lands on .van-field root (query [data-testid=x] input to type), van-button lands on native button, van-checkbox on root label; van-tabs -> [data-testid=x] .van-tab. Document these descendant selectors for QA.
- --no-shared is the established repo mode for module components (single instance per page); shared widgets only need a testId prop if truly reused across modules.
- check-testid compares against git HEAD per file; always pass --list on touched files (full src scan of 1300+ SFCs is very slow). Fix its '命名可疑' items (digit segments such as -1-btn/-00-00-btn) with word names before reporting.


## Override: imliveweb (首页H5 / plug-ins)


`imliveweb`（package name `imliveweb`，路由 hash、base `/plug-ins/`）是微赞微信端首页/插件 H5：Vue 2.7 + Vant 2.12 + Rsbuild 2 + vue-router 3 + Vuex；页面在 `src/pages`，公共组件在 `src/components`，路由模块在 `src/router/modules/*.router.js`。没有 `.codebuddy/rules/*元素定义规范*.mdc`，本仓库口径直接沿用父需求约定并补充如下：

- 模块前缀：`fixup-*`（装修首页及 `Fixup/com` 装修组件，细分 `fixup-home-`/`fixup-content-`/`fixup-classify-`/`fixup-topics-`/`fixup-exclusive-`/`fixup-live-shop-`/`fixup-short-video-`/`fixup-channel-`/`fixup-combination-`/`fixup-coupon-` 等）、列表页按页面 `topic-list-`/`channel-list-`/`camp-list-`/`short-video-list-`/`good-list-`/`group-list-` 等、`community-*`、`generalize-*` / `mycard-*` / `editmycard-*` / `team-details-*` / `topic-details-*` / `member-details-*` / `reward-center-*` / `reward-detail-*` / `distributor-list-*` 等、`empowers-*` / `account-*` / `select-account-*` / `delete-account-*`、`msg-center-*` / `msg-chat-*`、`recruiting-*`、`shop-list-*` / `shop-order-*` / `shop-pay-*`、`goods-index-*` / `goods-search-*` / `goods-list-*`、`sort-index-*` / `sort-search-*` / `sort-goods-*` / `sort-filter-*` / `sort-second-classify-*` / `sort-top-classify-*`、`pic-live-*`、`yili-*`、`kate-*`、`gift-coupon-*`、`annual-report-*` / `annual-report-2023-*`、`page-404-*` / `error-page-*` / `ban-page-*`。
- 类型后缀：`-btn` / `-input` / `-select` / `-tab` / `-tabs` / `-switch` / `-checkbox` / `-group` / `-radio` / `-card` / `-item` / `-link` / `-popup` / `-dialog` / `-action-sheet` / `-picker` / `-calendar` / `-form` / `-mask-btn` / `-entry` / `-list` / `-slider` / `-option` / `-sheet` / `-popover` / `-sidebar`。
- 公共组件固定语义 id：装修组件（`Fixup/com/*`，同一组件可在一页出现多次）、单实例浮层/全局组件（`MsgNewsCard`/`ServiceMsgCard`/`loginOff/dialog`/`privateDomainTraffic`/`vzan-address`/`empower`/`GoBack/BackToLive`/`ShareModal`/`AppShareBar`）以及语义固定的业务组件（`Goods/com/goodsList`、`Sort/com/goodsList`、`UserAgentStore`、`BindAgentIdPopup`、`outlink`、`CouponView/*`）都在组件内部用固定前缀 id，不额外透传 `test-id` prop；使用处（如 `<vzan-address>`、`<BindAgentIdPopup>`、`<FollowButton>`、`<ConfirmDialog>`）不重复加。列表行/选项行复用同一字面量 id，由行容器区分；同一时刻只渲染一支的 `v-if/v-else` 状态分支复用同一 id。
- 静态选项集（页签、排序/filter 选项、日期快捷项）不要多个节点共用同一字面量 id：改为派生 id（`v-for="(item, index) in list"` + `:data-testid="'prefix-' + (index + 1) + '-btn'"`，或 `btn.name` 等代码内固定 key）；可以为此调整 `v-for` 的解构别名，不改业务逻辑。接口数据行仍复用字面量 id，用容器 `nth-child`/文案定位，禁止拼 `item.id`/接口下标。
- Vant 2 选择器口径：`van-field`/`van-search` → `[data-testid=x] input`；`van-tabs` 根 id + `.van-tab:nth-child(n)`（或按文案）；`van-picker`/`van-area`/`van-datetime-picker`/`van-calendar` 根 id + `.van-picker__confirm` / `.van-picker__cancel`；`van-dialog` 根 id + `.van-dialog__confirm` / `.van-dialog__cancel`；`van-action-sheet` 根 id + `.van-action-sheet__item` / `.van-action-sheet__cancel`（自定义插槽项逐个挂）；`van-share-sheet` 根 id + `.van-share-sheet__option`；`van-uploader` → `[data-testid=x] input[type=file]`；`van-popup`/`van-overlay`/`van-list` 容器本身不挂；仅 `@click.stop` 的空处理 wrapper、`@touchstart`/`@scroll`/`@error`/`@load` 及纯展示 `van-cell` 不挂。
- 运行时验证：dev server 默认只监听局域网 IP（`http://192.168.x.x:port/plug-ins/`，`localhost` 可能打到机器上其它服务）；页面需在 URL 加 `?authen=false`（`App.vue created` 的匿名放行分支）才不经过授权即可渲染；无头 Chrome/Edge 用 `--remote-debugging-port` + 仓库内 `ws` 包走 CDP 检查 DOM/点击，比 `--dump-dom --virtual-time-budget` 稳定（后者常只拿到空壳）。
- 未整改文件：`pages/Login/login.vue`、`App.vue`、`Agent/userShareLink.vue` 无交互；`Common/RichText.vue`（仅正文图片预览）与纯列表 `CustomerDetail.vue.vue`/`clearListDialog.vue`/`YiliList.vue` 无控件；`Fixup/List/GoodList.vue` 商品行由子组件 `GoodsItem` 的 `sort-goods-item` 承载。

## Headless Chrome CDP when no browser test dependency exists

When a repo has no Playwright/Puppeteer and `agent-browser` is not on PATH, an installed Chrome/Edge plus an already-present `ws` package is enough for a real DOM check:

1. Start the dev server (check its printed URL: Rsbuild/Vite may bind only the LAN IP, so `http://192.168.x.x:port/...` works while `localhost` may hit another local service).
2. Spawn Chrome with `--headless=new --disable-gpu --no-sandbox --remote-debugging-port=<port> --user-data-dir=<temp> <url>`.
3. Poll `http://127.0.0.1:<port>/json`, open `webSocketDebuggerUrl` with `ws`, send `Runtime.enable` / `Page.enable`, then `Runtime.evaluate` to read `document.querySelectorAll('[data-testid]')`, duplicates, and to `.click()` / dispatch `input` events and assert follow-up DOM.
4. `chrome --headless --dump-dom --virtual-time-budget=...` is unreliable for SPA pages: it often dumps the empty shell before async route components render; prefer waiting inside the CDP session.

For apps with an anonymous guard (e.g. a query flag that skips auth in `created`), append it to the URL to render pages without backend login; expect API 404/401 console errors, which do not block template/DOM verification.
