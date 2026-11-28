# Stage 3 — Provider view

**Question:** does `providerVisibleTools` hide only gated placeholders, not usable info tools?

## What works

- `src/farmbench/tools/registry.ts#providerVisibleTools:736-738` is `TOOL_REGISTRY.filter(tool => tool.placeholder !== true)` — it does hide placeholders and keeps both info tools (not placeholders). Its callers are registry construction, schema cache and validity evidence (`src/farmbench/validity/evidence.ts:127`). **[source-verified]**

## What is broken / missing

- **F2 (MEDIUM, residual):** `providerVisibleTools` is not phase/state aware — no `available(state)` or phase filter. A consumer treating it as "what the provider can call now" over-discovers. The authoritative view is `src/farmbench/providers/prompt.ts#providerToolsForSession:734-754`, built from `availableTools(session)` which does apply `availableToolsForState`. **[source-verified]**

## How to fix

- Rename to `nonPlaceholderTools` (keeping a deprecated alias) and point docs at `providerToolsForSession`/`availableToolsForState` for discoverability. Symbol: `src/farmbench/tools/registry.ts#providerVisibleTools`.
