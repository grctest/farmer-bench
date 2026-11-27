# Findings and fixes — registry-visibility farmer

All findings **[source-verified]** with file/symbol and live-caller chain. No runtime probe (`bun` unavailable; no provider authorization).

## F1 — MEDIUM: `canonicalToolCode` is not a tool-name alias resolver

The prompt asks whether `src/farmbench/tools/tool-codes.ts#canonicalToolCode:897-902` maps advertised aliases to canonical tool names. It does not: it maps legacy **result/error codes** (`LEGACY_TOOL_CODE_ALIASES`) to `CanonicalToolErrorCode`. Tool-name aliases are resolved by `src/farmbench/runner/perturbation.ts#canonicalToolName:120-133`, and argument aliases by `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`. The named contract in the docs/prompt is misattributed.

**Fix:** re-document the three alias authorities explicitly; optionally expose a single `canonicalToolNameForAdvertised(name, profile)` wrapper for callers that want one entry point.

## F2 — MEDIUM: `providerVisibleTools` is not phase/state aware

`src/farmbench/tools/registry.ts#providerVisibleTools:736-738` is `TOOL_REGISTRY.filter(tool => tool.placeholder !== true)` only. It has no `available(state)` or phase filter, so a consumer treating it as "what the provider can call now" over-discovers. The authoritative provider view is `src/farmbench/providers/prompt.ts#providerToolsForSession:734-754`, built from `availableTools(session)`, which does apply `availableToolsForState` (`registry.ts:714-733`). Its actual callers are registry construction (647), schema cache (814) and validity evidence (`src/farmbench/validity/evidence.ts:127`).

**Fix:** rename to `nonPlaceholderTools` (keep a deprecated alias) and point docs at `providerToolsForSession`/`availableToolsForState` for discoverability.

## F3 — LOW: `Available tools:` is prompt-only, not in `get_observation`

`src/farmbench/providers/prompt.ts:447` builds the text line; `src/farmbench/tools/registry/observe.ts#get_observation:306-323` returns `buildObservation` plus `rumours` and no tool list. A tool-only agent cannot discover tools from the observation payload.

**Fix:** publish a bounded `availableTools` array in `get_observation` derived from `availableTools(session)`.

## Passing checks (source-verified)

- `get_info_network` (`registry/observe.ts:1429-1443`, `phase:'*'`) and `scout_field_visit` (`registry/info-economy.ts:535-540`, `phase:'*'`) have no `available`/`prerequisite`/`placeholder` flags — declared for all phases and states.
- Text discovery (`prompt.ts#visibleToolNames:257-259`), native schemas (`providerToolsForSession:735-751`) and dispatcher admission (`dispatcher.ts:1155-1159`) all use `availableTools(session)` — one authority.
- `scout_field_visit` handler returns a real `ok` envelope with cash/hours charges and a persisted scouting record (`info-economy.ts:541-616`); its `fieldId`/`focus` keys are in `COMMON_TOOL_ARG_KEYS`.
- `get_info_network` handler returns `code:'OK'` with a network snapshot (`observe.ts:1438-1442`) — notice-only risk not present.
- Scouting reaches a spray gate and settled efficacy (`field-work-resistance.ts:119-132`; `crop-operations.ts:667-672`).
