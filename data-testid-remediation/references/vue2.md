# Vue 2 stack notes

## Declare `testId` in Options API





```js
props: {
  testId: { type: String, default: '' }
}
```

```html
<button :data-testid="testId" @click="submit"><slot /></button>
```

`inheritAttrs` is usually left on, so unknown attrs fall through to the root element; declare `testId` explicitly anyway so callers get a documented contract.





## Element UI / Vant 2 components





For `<el-button>`, `<el-input>`, `<van-button>`, the attribute normally lands on the component root. Verify in DevTools: if the library absorbs attrs, wrap the control or bind `:data-testid` on the native element inside a custom component.





## `v-for` row actions





Bind one literal testid on each row action (`order-row-edit-btn`) and let the row container distinguish instances. Never interpolate `index` or `row.id` into the value.





## Vue 2 gotcha





`v-bind="$attrs"` alone does not document the contract and may put the attr on a non-interactive root when the component has multiple root nodes. Declare and bind `testId` on the real control.




## Sidebar mixin helper




Put the slug builder on the Options API mixin shared by every sidebar renderer (`$_menuTestId(item, prefix)`), then bind `:data-testid="$_menuTestId(citem)"` on the clickable root (`<component :is="...">`, the row `div`, or the popup row). Do not compute the id inline in each template: the spread list, collapse list and common-function popup drift apart and the same menu ends up with two different ids. See common.md#backend-driven-menu-items.



## Bulk-edit verification without a browser



On a Vue 2 repo with 100+ touched .vue files, verify in three cheap passes before trying a dev server: (1) npx eslint on the changed files and compare the per-file error count against the same file from the base branch (git show master:<path> | npx eslint --stdin --stdin-filename <path>) — equal counts prove you added no lint error; (2) compile every template with require('vue-template-compiler').parseComponent + compile() to catch broken tags before webpack; (3) run the id scan on the changed file list, not the whole tree, so legacy files do not drown the output.


## Dynamic form fields


See common.md#Dynamic form fields from API config; in Vue 2 the per-field v-for means the id must be a literal per type branch, never :key or item.name.

## Scoped slots are not in children

When scripting a `vue-template-compiler` audit over SFC templates, nodes inside `<template #default>` / `#reference` / other scoped slots are stored in `node.scopedSlots` (an object), not in `node.children`; branch blocks also move to `ifConditions[].block`. A walker that only recurses `children` silently reports zero ids for templates whose controls sit inside a slot wrapper (e.g. a page wrapped in a custom pull-refresh component), and can report false "uncovered" nodes. Walk `children`, `ifConditions[].block` and `Object.values(scopedSlots)` (with a visited set to avoid revisiting the same block) and validate by compiling each SFC with `compiler.compile` so malformed attributes are caught anyway.
