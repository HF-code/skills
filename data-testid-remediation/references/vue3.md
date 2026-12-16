# Vue 3 stack notes

## `<script setup>` prop

















```vue
<script setup lang="ts">
defineProps<{ testId: string }>()
</script>

<template>
  <button :data-testid="testId"><slot /></button>
</template>
```

Business page: `<AppButton test-id="order-list-search-btn">查询</AppButton>` (kebab-case in template maps to the camelCase prop).

















## `inheritAttrs: false` and multi-root components

















If the component sets `inheritAttrs: false` or has a fragment root, explicitly bind the attr on the interactive element:

```vue
<script setup lang="ts">
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
</script>

<template>
  <button v-bind="attrs" :data-testid="testId"><slot /></button>
</template>
```

Do not rely on automatic fallthrough; check the rendered DOM.

















## Vue 3 gotcha

















`useAttrs()` is not reactive in the same way as props in all cases; prefer the declared `testId` prop for the stable id and use `$attrs` only for unrelated passthrough.
















## Runtime DOM check
















Inspect the rendered DOM after mounting; fallthrough and multi-root components can hide the attribute from selectors.















## Compose derived ids from the testId prop















One prop can cover a control plus its affordances without extra props. Derive suffixes in the template and let `undefined` remove the attribute:

```vue
<script setup>
defineProps({ testId: String }) // no default: absent prop -> no attribute
</script>

<template>
  <div class="vz-input">
    <input :data-testid="testId" />
    <span :data-testid="testId ? `${testId}-text-btn` : undefined">获取验证码</span>
    <img :data-testid="testId ? `${testId}-eye-btn` : undefined" @click="toggle" />
  </div>
</template>
```

Callers pass only `test-id="login-code-input"`; QA gets `login-code-input`, `login-code-input-text-btn`, `login-code-input-eye-btn`. Keep the suffix vocabulary small and fixed (`-btn`, `-search-btn`, `-cancel-btn`, `-confirm-btn`) so ids stay predictable across modules.














## Vant 4 field / search hit test














Vant 4 `Field` builds its `<input>` internally (`inputAttrs` is not configurable), so `data-testid` cannot be bound on the native input. It falls through to the field root (`.van-cell`), which wraps exactly one editable control. Agree with QA on the descendant selector `[data-testid="cashier-keyword-input"] input`; `van-search` forwards attrs to the inner field, so the same selector form applies. For `van-tabs` the per-tab nav item is rendered by the parent, so put the id on `<van-tabs>` and target `[data-testid="ranking-order-tabs"] .van-tab` (nth). See vue2.md#"Element UI / Vant 2 components" for the generic version of this rule.













## Element Plus attribute fall-through








In Element Plus 2.9 the selector target differs per component; always confirm the rendered node, not the template:

| Component | `data-testid` lands on | QA selector |
| --- | --- | --- |
| `el-input` | the real `<input>` / `<textarea>` (`inheritAttrs: false`, attrs bound to the inner control) | `[data-testid=x]` |
| `el-select` | root `div.el-select` | `[data-testid=x]` to open, `[data-testid=x] input` to type |
| `el-pagination` | root `div.el-pagination` | `[data-testid=x] .btn-next`, `.el-pager li`, `.el-select` |
| `el-table` | root `div.el-table` | `[data-testid=x] .el-table__row` |
| `el-checkbox` | root `<label>` | `[data-testid=x]` (label click toggles, Vue updates on next tick) |
| `el-button`, `el-link` | the native `<button>` / `<a>` | `[data-testid=x]` |

Do not assume “wrapper + descendant input” for `el-input`: that pattern belongs to Vant, where the attr stays on the cell root.








## Element Plus date picker absorbs data-testid










`el-date-picker` forwards `$attrs` to its `ElTooltip`, so `data-testid` never reaches the DOM (verified in 2.9.4: neither the editor root nor the inputs carry it). Bind the id on the nearest element that contains exactly one picker and document a descendant selector:

```vue
<div class="date-range" :data-testid="testId ? `${testId}-date-picker` : undefined">
  <el-date-picker v-model="value" type="daterange" />
</div>
```

When no dedicated wrapper exists, add `<span :data-testid="..." style="display: contents">` around the picker: `display: contents` keeps the flex layout unchanged and `querySelector` still finds the element.

QA selector: `[data-testid=x] input` for typing, `[data-testid=x] .el-date-editor` to click open the panel. Clicking the wrapper itself fails in Playwright because a `display: contents` element has no box.










## Config-driven filter bars









When one `SearchBar` renders `v-for="item in searchList"`, do not force the page to annotate every config entry. Pass a module prefix (`test-id="pickup-statistics"`) and derive each control from the field key:

```js
function fieldTestId(item, type) {
  if (item?.testId) return item.testId; // per-item override for cryptic API names
  if (!props.testId || !item?.value) return undefined;
  return buildTestId(props.testId, item.value, type); // camelCase -> kebab-case
}
```

`buildTestId("pickup-statistics", "TenantId", "input")` -> `pickup-statistics-tenant-id-input`. Field keys come from static config (`type: "input" | "select" | "date"`), so the id is stable; API-driven option lists stay untagged — QA selects options by visible text (`.el-select-dropdown__item`).







## Arco Design Vue attribute fall-through







Verified in @arco-design/web-vue 2.x with a probe page + Playwright. `data-testid` placed directly on the component:

| Component | Landed node | QA selector |
| --- | --- | --- |
| `a-input`, `a-input-search`, `a-input-password` | `span.arco-input-wrapper` | `[data-testid=x] input` |
| `a-textarea` | `div.arco-textarea-wrapper` | `[data-testid=x] textarea` |
| `a-input-number` | `span.arco-input-wrapper` (also matches 2 stepper buttons) | `[data-testid=x] input` |
| `a-input-tag` | `span.arco-input-tag` | `[data-testid=x] input` |
| `a-select` | `span.arco-select-view` (the click target that opens the panel) | `[data-testid=x]` to open |
| `a-switch` | `button.arco-switch` | `[data-testid=x]` |
| `a-checkbox`, `a-radio` | `label.arco-checkbox` / `label.arco-radio` | `[data-testid=x]` |
| `a-checkbox-group`, `a-radio-group` | `span` root (not interactive) | tag the child checkbox/radio instead |
| `a-date-picker`, `a-range-picker` | `div.arco-picker` | `[data-testid=x] input` (range: two inputs) |
| `a-pagination`, `a-tabs`, `a-table`, `a-upload` | `div` root | `[data-testid=x] .arco-pagination-item` / `.arco-tabs-tab` / `.arco-table-checkbox` / `input` |

Inputs swallow the attribute: pass it as `inputAttrs` / `textareaAttrs` instead, and it lands on the real `<input>` / `<textarea>`:

```vue
<a-input :input-attrs="{ 'data-testid': 'agent-keyword-input' }" />
<a-textarea :textarea-attrs="{ 'data-testid': 'agent-desc-input' }" />
<a-input-number :input-attrs="{ 'data-testid': 'agent-max-input' }" />
```

Prefer the `*-attrs` form for text entry (direct hit on the native control); use the direct attribute only for click-style widgets. Opening a date picker or select does not duplicate the id — the popup panel does not receive `$attrs`. Arco icon components render `<svg>` as root and inherit attrs, so an icon used as a row action can carry the id directly.






## Arco Design vendor-owned confirm buttons






Arco `a-modal` and `a-popconfirm` render their own 确定/取消 buttons, so the id cannot be placed on an element. Both expose `okButtonProps` / `cancelButtonProps` which are merged into the inner `a-button` and reach the real `<button>`:

```vue
<a-popconfirm
  content="确定要删除吗？"
  :ok-button-props="{ 'data-testid': 'agent-delete-confirm-btn' } as any"
  :cancel-button-props="{ 'data-testid': 'agent-delete-cancel-btn' } as any"
  @ok="handleDelete(record)"
>
```

`as any` is required: `ButtonProps` declares only the known button props and rejects `data-*` with TS2353. When the modal already declares a `#footer` slot, tag those buttons directly instead. Popconfirm content is unmounted on close, so one shared confirm id per action type is unambiguous even when every row has its own popconfirm.





## Auditing .vue template boundaries





When scripting an inventory audit over `.vue` files, `indexOf('</template>')` truncates the file at the first slot tag (`<template #icon>...</template>`), so the scan silently stops a few lines in and reports a false "all clean". Use the line-start root close instead:

```python
m = re.search(r"\n</template>", src)  # or grep '^</template>'
tpl = src[:m.start()]
```

Also make the tag scanner quote-aware (walk characters, skip `>` inside `"..."`), otherwise `:disabled-date="(c) => f(c)"` ends the tag early and the attribute search misses real hits.




## Element Plus cascader absorbs data-testid




Verified with `el-cascader` in Element Plus 2.8: `data-testid` placed on the component never reaches the DOM (the attr is swallowed, same class of problem as `el-date-picker`). Wrap the picker in a zero-layout container and keep the id there:

```vue
<span :data-testid="testId ? `${testId}-cascader` : undefined" style="display: contents">
  <el-cascader v-model="value" :options="options" />
</span>
```

QA selector: `[data-testid=x] .el-cascader` to click/open, `[data-testid=x] input` to type. Do not click the wrapper itself — `display: contents` elements have no box. A form-item that holds only the cascader may carry the id instead, but form-items that also hold a detail input need the span wrapper.



## Shared table wrapper maps one prefix to table and pagination



A shared table wrapper (`VTable`) that spreads `$attrs` onto both `el-table` and `el-pagination` produces duplicate ids when a page writes `data-testid` on the wrapper. Expose one `testId` prop instead and derive both ids:

```vue
<el-table :data-testid="testId ? `${testId}-table` : undefined" v-bind="attrsWithoutTestId" />
<el-pagination :data-testid="testId ? `${testId}-pagination` : undefined" v-bind="attrsWithoutTestId" />
```

`attrsWithoutTestId` must strip `data-testid` from `useAttrs()` before spreading, otherwise the caller's attribute still lands on both nodes. Pages pass `test-id="goods-list"` and QA gets `goods-list-table` / `goods-list-pagination`; a page that forgets the prop renders no table id, so include the prop check in the audit.


## Standalone probe when the app dev server will not boot


When the app's own `vite.config.js` cannot start (missing plugin such as `vite-plugin-html`, broken env), mount real components through a throwaway probe instead of a full dev server. Create `probe/index.html` + `probe/main.js` and a standalone `probe/vite.probe.config.mjs`:

- `root: probe`, `plugins: [vue(), AutoImport({ imports: ['vue','vue-router'], resolvers:[ElementPlusResolver()], dts:false }), Components({ resolvers:[ElementPlusResolver()], dts:false })]`; `dts: false` is mandatory or the tracked `auto-imports.d.ts` / `components.d.ts` get rewritten.
- copy the repo aliases (`@`, `@com`, `@api`, ...) into the probe config.
- alias `vue` to `node_modules/vue/dist/vue.esm-bundler.js` when the probe uses a runtime `template:` string, otherwise Vue warns that runtime compilation is unsupported and nothing renders.
- register `app.use(ElementPlus)` and any globally auto-imported wrapper components (`VTable`) explicitly: the probe root is outside `src`, so `unplugin-vue-components` cannot resolve them for the probe's own template or for pages whose auto-import scan depends on `root/src`.

With that setup a real page like `orderPurchaseView` mounts with empty API data, and `document.querySelector('[data-testid=x]')` confirms the wrapper contract (`-table` on `div.el-table`, `-pagination` on `div.el-pagination`, dialog ids on real `button`/`input`). Delete `probe/` afterwards.

## Headless Chrome probe with compiled SFC templates

- Compile the real template with @vue/compiler-dom `compile(tpl, { mode: 'function' })`, expose it via `new Function('Vue', code)(Vue)`, mount in headless Chrome (`chrome --headless=new --disable-gpu --no-sandbox --allow-file-access-from-files --virtual-time-budget=4000 --dump-dom file:///...`) with mocked setup state and stub components/directives. Run assertions synchronously in page script and print JSON into a <pre> node.
- Pitfall: do NOT inline node_modules/vue/dist/vue.global.js into the probe HTML. It contains the literal string `<!--` in an error message, which switches the HTML parser to escaped script data and swallows every following inline script (page stays at the initial placeholder). Load it with `<script src=".../vue.global.js"></script>` instead.
- Test real behaviour, not only existence: set input.value + dispatch input event, then click the submit node and assert the captured method arg contains the typed value.
