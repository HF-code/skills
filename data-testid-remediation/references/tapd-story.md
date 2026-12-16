# TAPD sub-story archive

Every remediation that targets a 微赞/星享 front-end app ends here. The code change is not the deliverable; the sub-story is what QA and the PM read.

## When to run

- The user invokes this skill by name together with an app, repo or product end, e.g. 「用 data-testid-remediation 整改 marketing_admin」「用 data-testid-remediation 做门店系统 H5」.
- Any remediation inside a 微赞/星享 repo, even if the user did not mention TAPD.
- Run it **after** edit + verification + knowledge accumulation, as the last step, in the same turn. Never defer it to "next time" or leave it as a suggestion.

Skip only when the user explicitly says not to create the story (e.g. 「先不建单」「只改代码」). Say so in the final report.

## Fixed target

| Item | Value |
| --- | --- |
| Workspace | `38260062` |
| Parent story | `1138260062001032125` — 微赞+星享 按项目，前端代码增加 data-testId |
| Parent URL | https://www.tapd.cn/tapd_fe/38260062/story/detail/1138260062001032125 |
| `workitem_type_id` | `1138260062001000132` (inherited from parent) |
| `category_id` | `1138260062001000315` (inherited from parent) |

One app = one child story. Do not create one story per module or per batch of files.

Existing children, use either as a layout sample (`get_stories_or_tasks` with its `id`):

| Child id | Title | Repo |
| --- | --- | --- |
| `1138260062001032126` | 营销后台 | `marketing_admin` |
| `1138260062001032138` | 门店系统H5端 | `store_mobile` |

Read one before writing a new story so headings, table markup and tone match. Take the **structure** only — modules, routes and numbers must come from the app being remediated.

## Procedure

1. **Resolve the title** from the product end, not the repo folder: existing children are 「营销后台」 for `marketing_admin` and 「门店系统H5端」 for `store_mobile`. If the app has no clear product name, use `<业务>-<端>` (e.g. 选品后台、供应商后台 H5).
2. **Dedupe first**:

   ```python
   get_stories_or_tasks(
       workspace_id=38260062,
       options={"entity_type": "stories", "parent_id": "1138260062001032125",
                "fields": "id,name,parent_id", "limit": 50},
   )
   ```

   Match by title, or by the repo name mentioned in an existing description. Found → `update_story_or_task` with the new description and keep the id; not found → `create_story_or_task`.
3. **Create** with:

   ```python
   create_story_or_task(
       workspace_id=38260062,
       name="<应用名>",
       options={
           "entity_type": "stories",
           "parent_id": "1138260062001032125",
           "workitem_type_id": "1138260062001000132",
           "category_id": "1138260062001000315",
           "owner": "<父需求的处理人>",
           "description": "<HTML from the template below>",
       },
   )
   ```

   `iteration_id` stays `0` unless the parent has a real iteration.
4. **Report** the returned URL in the final answer, together with the parent URL.

## Description template

Five sections, always in this order and with these headings. Every sentence must come from evidence you actually read in the repo (router files, `package.json`, `src/components`, `src/api`); never copy another app's module table.

```html
<h3>一、项目定位</h3>
<ul>
  <li>仓库：<b>&lt;repo&gt;</b>（一句话业务定位，谁在用、解决什么）。</li>
  <li>技术栈：Vue &lt;2|3&gt; + &lt;构建工具&gt; + &lt;UI 库&gt; + &lt;状态管理&gt; + vue-router &lt;版本&gt;（路由模式 / base 路径）。</li>
  <li>运行形态：<b>&lt;启动命令&gt;</b>，本地端口 <b>&lt;port&gt;</b>，访问 &lt;URL 模板&gt;。</li>
  <li>账号类型 / 权限模型：&lt;有则写清枚举值与菜单差异，无则整行删除&gt;。</li>
  <li>目录约定：页面 <b>src/…</b>；路由 <b>src/…</b>；接口 <b>src/…</b>；状态 <b>src/…</b>；公共组件 <b>src/…</b>；枚举/配置 <b>src/…</b>。</li>
</ul>

<h3>二、功能模块与页面清单（本项目包含的业务模块）</h3>
<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse">
  <tbody>
    <tr><th>模块</th><th>路由（前缀 &lt;base&gt;）</th><th>页面说明</th><th>页面文件</th></tr>
    <tr><td><b>&lt;模块名&gt;</b></td><td>/xxx</td><td>页面做什么：筛选、列表、行操作、弹窗</td><td>src/views/xxx/index.vue</td></tr>
  </tbody>
</table>

<h3>三、模块公共能力（改动会跨模块影响，需回归）</h3>
<ul>
  <li><b>基础控件</b> &lt;组件目录&gt;：逐个列出会被多页复用的控件。</li>
  <li><b>业务组件</b>：跨模块的业务组件。</li>
  <li><b>弹窗体系</b>：动态挂载方式与弹窗名单（确认/取消要重点回归）。</li>
  <li><b>接口与域名</b>：接口目录、域名集中配置文件。</li>
  <li><b>路由与鉴权</b>：路由守卫、权限码机制。</li>
  <li><b>状态</b>：store 文件与职责。</li>
</ul>

<h3>四、data-testId 整改口径（本次改动）</h3>
<ul>
  <li><b>命名规则</b>：{模块}-{语义}-{类型}，全小写 + 连字符，字符集仅 [a-z0-9-]；类型后缀固定词汇 &lt;列出本项目实际用到的后缀&gt;，例：login-phone-input。</li>
  <li><b>组件契约</b>：共享组件不写死 id，由页面传 <b>test-id</b>，如 &lt;vzan-input test-id="login-phone-input" /&gt;；派生规则（-text-btn / -eye-btn 之类）写清楚。</li>
  <li><b>第三方组件取值方式</b>：UI 库内部结构无法直接绑定，写出自动化脚本可直接用的选择器，如 van-field → <b>[data-testid=x] input</b>。</li>
  <li><b>覆盖范围</b>：本次覆盖哪些模块、共 <b>&lt;N&gt; 个 .vue 文件、&lt;M&gt; 个 testid</b>（数字必须来自本次实际统计）。</li>
  <li><b>不属于本项目</b>：明确列出同产品其它端，避免 QA 误测。</li>
</ul>

<h3>五、当前进度</h3>
<ul>
  <li>代码整改已完成，分支 <b>&lt;真实分支名&gt;</b>（基于 &lt;基线分支&gt;），&lt;待评审合入 | 已合入&gt;。</li>
  <li>校验：&lt;ESLint / tsc / build&gt; 结果；浏览器实测了哪些控件、是否命中真实节点。</li>
  <li>若后续新增页面或控件，请在下方评论标注模块名，并按「四」的命名与选择器口径补充。</li>
</ul>
```

HTML conventions (TAPD rich text, match the existing children):

- Section headings use `<h3>一、…</h3>`; lists use `<ul><li><b>label</b>：value</li></ul>`; emphasis uses `<b>`.
- Tables carry `border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse"`.
- Line breaks inside a section are `<br />`; do not wrap everything in `<p>`.
- Escape literal `<`, `>` and `&` as `&lt;`, `&gt;`, `&amp;`; keep real tags (`<h3>`, `<ul>`, `<li>`, `<b>`, `<table>`) raw. Write a generic type as `&lt;repo&gt;`, not `<repo>`.

## Content rules

1. **No invented facts.** File counts, testid counts, branch names, ports and routes must be read or measured in this run. If something is unknown, write 「待确认」 instead of guessing.
2. **Scope discipline.** The sub-story describes this app only. Never list modules that belong to another end, and never reuse the 营销后台 / 门店系统 tables.
3. **Numbers are auditable.** Prefer the form 「共 N 个 .vue 文件、M 个 testid」 only when produced by a command whose output you saw.
4. **No secrets.** No tokens, cookies, internal account lists or customer data.
5. **Update, don't duplicate.** A second remediation on the same app updates the existing child story; keep the original sections and refresh 四、五.
