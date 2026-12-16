# Mini-program stack notes

## WXML native components

Add the attribute directly on the interactive native component:

```xml
<button data-testid="login-submit-btn" bindtap="submit">提交</button>
<input data-testid="login-account-input" value="{{account}}" />
```

## Custom components

Expose a `testId` property and bind it on the interactive root inside the component. If the automation tool selects the outer host node, also pass the attribute at the usage site so both host and inner control are discoverable:

```xml
<AppButton test-id="login-submit-btn" class="..." />
```

Check the actual WXML tree produced by the platform; custom components add a host node, and an attr bound only inside may not be visible to selectors that stop at the host.

## Verification note

`document.querySelector` does not exist in mini-program runtime. Use the platform's automation/selector API and record the exact query form here when a new tool is encountered.
