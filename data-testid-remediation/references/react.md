# React stack notes

## Function component prop

```jsx
function AppButton({ testId, children, ...rest }) {
  return (
    <button data-testid={testId} {...rest}>
      {children}
    </button>
  )
}
```

Spread `...rest` after `data-testid` only if callers are trusted not to override the id; otherwise spread first and set `data-testid` last.

## Hook-based / wrapper components

Forward `testId` through wrappers explicitly. A `forwardRef` component does not forward arbitrary custom props by itself.

## Testing Library

Query with `screen.getByTestId('order-list-search-btn')`. Keep values stable so tests survive copy/style changes. Never derive them from `Date.now()`, `Math.random()` or row ids.
