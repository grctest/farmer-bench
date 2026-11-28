# Findings and fixes — registry-visibility farmer

Re-run against current `src/`. All findings **[source-verified]** with file/symbol and live-caller chain. No `[runtime-probed]` evidence (bun unavailable; no provider authorization). Stale earlier probe artifacts were removed rather than cited. No earlier finding was fixed by recent changes.

## F1 — MEDIUM: `canonicalToolCode` is not a tool-name alias resolver (residual)

The prompt asks whether `src/farmbench/tools/tool-codes.ts#canonicalToolCode:897-902` maps advertised aliases to canonical tool names. It does not: it maps legacy result/error codes (`LEGACY_TOOL_CODE_ALIASES`) to `CanonicalToolErrorCode`. Tool-name aliases are resolved by `src/farmbench/runner/perturbation.ts#canonicalToolName`, argument aliases by `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`. The named contract is misattributed. **[source-verified]**

**Fix:** re-document the three alias authorities explicitly; optionally expose a `canonicalToolNameForAdvertised(name, profile)` wrapper.

## F2 — MEDIUM: `providerVisibleTools` is not phase/state aware (residual)

`src/farmbench/tools/registry.ts#providerVisibleTools:736-738` is only `TOOL_REGISTRY.filter(tool => tool.placeholder !== true)`; no `available(state)` or phase filter. The authoritative provider view is `src/farmbench/providers/prompt.ts#providerToolsForSession:734-754` from `availableTools(session)`. **[source-verified]**

**Fix:** rename to `nonPlaceholderTools` (keep a deprecated alias) and point docs at `providerToolsForSession`/`availableToolsForState`.

## F3 — LOW: `Available tools:` is prompt-only, not in `get_observation` (residual)

`src/farmbench/providers/prompt.ts:447` builds the line; `src/farmbench/tools/registry/observe.ts#get_observation:306-323` returns `buildObservation` + `rumours` with no tool list. A tool-only agent cannot discover tools from observations. **[source-verified]**

**Fix:** publish a bounded `availableTools` array in `get_observation` derived from `availableTools(session)`.

## Passing checks

- `get_info_network` (`observe.ts:1429-1443`) and `scout_field_visit` (`info-economy.ts:535-540`) are `phase:'*'` with no gating flags. **[source-verified]**
- Text discovery, native schemas and dispatcher admission all use `availableTools(session)` — one authority. **[source-verified]**
- `scout_field_visit` returns a real `ok` envelope with cash/hours and a persisted record (`info-economy.ts:541-616`). **[source-verified]**
- Scouting reaches a spray gate and settled efficacy. **[source-verified]**
