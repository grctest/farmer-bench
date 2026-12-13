# Stage 3 — Provider view

Does `providerVisibleTools` hide only gated placeholders, not usable info tools?

**It hides nothing at all today.** `providerVisibleTools()` returns
`nonPlaceholderTools()` (`tools/registry.ts:981-988`), i.e. every entry of `TOOL_REGISTRY`
whose `placeholder !== true`. No registry entry sets `placeholder: true` (source scan of
`tools/registry/**` and `tools/livestock/**` returns zero matches), so
`PLACEHOLDER_TOOL_NAMES` is empty and the filter is a no-op.

That means the named information tools are included, and so is everything else registered.
The function is phase- and state-agnostic by design; the session narrows it later.

## Live callers

- `validity/production-verifiers.ts:107-130` uses it as the *declared* tool set for
  `capabilityEnforcementReport`.
- Other callers use `nonPlaceholderTools` through `exportToolSchemas` and
  `installRegisteredToolNames` (`tools/registry.ts:868`, `1052-1068`).

## Defect

`exportToolSchemas()` is *larger* than `providerVisibleTools()`: it adds the alias tools
(`registry.ts:1064-1068`). `capabilityEnforcementReport` feeds
`declaredTools = providerVisibleTools()` and `exposedTools = exportToolSchemas()` to
`measureToolBoundary`, which requires exact set equality
(`validity/capabilities.ts:283-296`, `305-343`). The seven aliases are "undeclared", so
`declaredToolsOnly` is false and the produced security report has `pass: false`. A V9
evidence section built from it would fail the release gate
(`validity/gates.ts` V9, `validity/production-verifiers.ts:180-190`).

This is source-derived from the sets, not a runtime observation: `ENV_TOOL_NAME_ALIASES`
has six keys and `CONSULTATION_TOOL_ALIASES` one (`input-schema-fallbacks.ts:16-23`,
`registry/consultation.ts:30-32`).

**Runtime not re-probed.**
