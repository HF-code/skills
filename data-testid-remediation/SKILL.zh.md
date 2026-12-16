# data-testid 整改（中文对照文档）

> 说明：本文件仅供人阅读，加载器只读取 `SKILL.md`，本文件不会被加载。行为规则以 `SKILL.md` 为准；两者冲突时以 `SKILL.md` 为准。

用于把“前端交互控件补稳定 `data-testid`”这类整改标准化，覆盖 Vue 2 / Vue 3 / React / 原生 HTML / 小程序，并要求按技术栈沉淀知识、重复内容合并到一处。

## 一、不可违反的契约

1. 属性名必须是全小写 `data-testid`。`data-testId`、`data-test-id`、`test-id` 都不对，除非目标仓库有明确且更严格的本地规范。
2. 只给可交互控件加：输入框、按钮、Tab、下拉、勾选/开关、表格行操作、弹窗确定/取消等所有可点/可输入节点。纯文案、图标、装饰节点不加。
3. 命名用小写字母 + 连字符，格式 `{模块}-{语义}-{类型}`，例如 `login-account-input`、`login-submit-btn`、`login-agreement-checkbox`、`order-row-edit-btn`。
4. 公共组件禁止写死 `data-testid`；要提供 `testId` prop（或框架等价能力），由业务页传入具体值。
5. 列表行内同类操作可以共用同一个 testid，靠行容器区分；禁止使用随机数、时间戳、哈希、订单号等易变值。
6. 属性绑在真正的 `input` / `button` / 可点击根节点上，不要绑在外层包裹节点上。
7. 仅改文案或样式时不要改已有 testid；只有业务语义变化才改，并知会测试。
8. 目标仓库若有更严格的本地规范（例如 `.codebuddy/rules/*元素定义规范*.mdc`），以仓库规范为准，并把差异记到 `references/common.md` 的 `Repo-specific overrides` 章节，不要削弱 `SKILL.md` 的全局契约。

## 二、执行流程

0. **按项目触发**：用户点名本技能并给出应用名（「用 data-testid-remediation 整改 marketing_admin」），即为开工信号，不再确认范围，一路做到建单：
   - 应用名映射到仓库目录；只有两个目录都可能时才问一次。
   - 仓库自带的 `.codebuddy/rules/*元素定义规范*.mdc` 优先于本技能契约，有则先读。
   - 按仓库现有分支规范新建整改分支，不要直接改发布分支。
   - 本轮必须完成 TAPD 子需求的新建/更新（见第五节）。

1. **识别技术栈**：从 `package.json` / 文件后缀 / 目录结构判断，编辑前先读对应参考文件：
   - `references/common.md`：必读，跨技术栈通用规则与验收。
   - `references/vue2.md`：Vue 2 / Options API / Element UI / Vant 2。
   - `references/vue3.md`：Vue 3 `<script setup>` / Composition API。
   - `references/react.md`：React / JSX / Testing Library。
   - `references/miniprogram.md`：微信小程序 / WXML / 原生组件。
   - 其他技术栈：在 `references/` 下新建 `<stack>.md`，格式与现有文件一致，再按同样流程执行。
2. **盘点**：列出本次范围内所有可交互控件、当前 testid（如有）、拟用值；检查重复、动态值、公共组件写死的情况。
3. **修改**：按参考文件中的框架写法落地，优先在组件边界加一次 prop，而不是到处改调用点。
4. **验收**：按下面清单验证；能做浏览器/运行时检查时不要只做静态检查。
5. **沉淀知识**：必须执行，见第四节。
6. **回写 TAPD 子需求**（微赞/星享项目必做）：在父需求 `1138260062001032125`（微赞+星享 按项目，前端代码增加 data-testId）下新建或更新本项目子需求，按 `references/tapd-story.md` 的五节 HTML 格式写，与代码改动同一轮完成，不要留到下次。

## 三、验收清单

- `document.querySelector('[data-testid="xxx"]')` 能定位到预期的交互节点，点击/输入能触发真实行为。
- 拟用值中不含时间戳、哈希、订单号等易变片段。
- 公共组件源码里 grep 不到硬编码的字面量 `data-testid="..."`；值由调用方传入。
- 命名符合 `{模块}-{语义}-{类型}`，且只含 `[a-z0-9-]`。
- 文案/样式变更没有误改已有 testid。

## 四、知识沉淀

目标：一条知识只存一份。只有三个桶：

| 桶 | 文件 | 放什么 |
| --- | --- | --- |
| 通用 | `references/common.md` | 所有技术栈都成立的规则：命名、范围、验收、反模式、仓库特例、一次性决策。 |
| 技术栈专属 | `references/vue2.md`、`vue3.md`、`react.md`、`miniprogram.md`、…… | 必须点名框架才能写清的语法、属性透传、框架坑。 |
| 重复 | 不存在 | 同一条知识适用于两个以上技术栈时，提升到 `common.md`，栈文件只留一行指针。 |

规则：

1. 写入前先 grep `references/` 下所有文件，确认没有同义条目；完全相同的知识必须合并到一处，禁止重复追加。
2. 用 upsert 脚本写入，按标题去重，跨文件完全相同的正文会被拒绝：

   ```bash
   python scripts/upsert_knowledge.py --list
   python scripts/upsert_knowledge.py --stack common --heading "Avoid volatile values" --text "Never embed timestamps or order IDs in a testid."
   python scripts/upsert_knowledge.py --stack vue3 --heading "defineProps with testId" --file ./note.md
   python scripts/upsert_knowledge.py --stack react --heading "Testing Library query" --text "..." --dry-run
   ```

   同一标题 + 同一正文重复执行是空操作（`unchanged`）。
3. 每次整改至少写一条：新的栈专属写法/坑，或通用结论写进 `common.md`。如果已有章节已覆盖，就什么都不写，并在交付说明中写 `already covered by <file>#<heading>`。
4. 栈参考文件保持短、事实化；不要复制 `common.md` 的内容，用章节名引用即可。

## 五、TAPD 归档（微赞 / 星享）

子需求才是 QA 实际验收的载体，只在对话里汇报不算完成。

| 项 | 值 |
| --- | --- |
| 项目 ID | `38260062` |
| 父需求 | `1138260062001032125` — 微赞+星享 按项目，前端代码增加 data-testId |
| 子需求字段 | `parent_id=1138260062001032125`、`workitem_type_id=1138260062001000132`、`category_id=1138260062001000315`、`owner` 取父需求处理人 |

1. 一个应用一个子需求，标题用产品端名称（`marketing_admin` → 「营销后台」，`store_mobile` → 「门店系统H5端」），不要用仓库目录名或日期。
2. 先查父需求下的子需求，已存在就更新，不要重复建。
3. 描述用 `references/tapd-story.md` 的五节 HTML 模板（一、项目定位 / 二、功能模块与页面清单 / 三、模块公共能力 / 四、data-testId 整改口径 / 五、当前进度），内容必须来自本次实际读取与统计。
4. 只有用户明确说「先不建单」时才跳过，并在交付说明里写明。

## 六、交付内容

报告：改动文件清单、新增/修改的 testid 值、验收结果、本次写入的知识章节（或 `already covered by <file>#<heading>`）、TAPD 子需求链接（跳过时给父需求链接）。
