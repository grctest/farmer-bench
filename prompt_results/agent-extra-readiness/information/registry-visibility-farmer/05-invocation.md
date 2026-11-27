# Stage 5 — Invocation

Does a listed info tool reach `invokeTool` and return a real `ok` envelope?

## What works

- `get_info_network` handler returns `{state, code:'OK', data: informationNetworkSnapshot(state)}` (`src/farmbench/tools/registry/observe.ts:1438-1442`) — no phase check inside the handler, consistent with `phase: '*'`. **[source-verified]**
- `scout_field_visit` handler validates field/focus, checks cash and owner hours, charges and appends a scouting record, returning `code:'OK'` on success (`src/farmbench/tools/registry/info-economy.ts:541-616`). Its required keys `fieldId` and `focus` are present in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:683,747`), so its generated schema can express the call. **[source-verified]**
- `invokeTool` wraps handler results in `ToolEnvelope` with `status`/`stateHash`/`navCents` (`lat.md/public-api.md#Tool envelopes`, dispatcher). **[source-verified]**

## What is broken / missing

- Neither tool returns a phase-lock rejection in its handler; a rejection would come only from the dispatcher phase gate (`dispatcher.ts:1000-1014`). Since both are `'*'`, no phase-lock path is reachable for them. **[source-verified]**
- No runtime probe run. **[environment-verified]**

## Fix

No source fix needed for these two tools; add a scripted `--seed 1` smoke probe that calls both in all four phases and asserts `ok === true`.
