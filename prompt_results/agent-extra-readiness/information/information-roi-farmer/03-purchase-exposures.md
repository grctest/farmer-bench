# Stage 3 — Purchase exposures

Are the four purchase tools exposed, routed and real cash debits under `--seed 1`?

## What works

- All four are registered with phase `'*'` and no state predicate: `buy_sensor` (`info-economy.ts:259-265`), `subscribe` (407-413), `scout_field_visit` (535-540), `run_strip_trial` (704-709). **[source-verified]**
- Live chain: `infoEconomyToolEntries` → `TOOL_REGISTRY` (`registry.ts:136`) → `availableToolsForState` (714) → `invokeTool`. **[source-verified]**
- Handlers really debit: `buy_sensor` uses `installedSensor`/cash path after validating `quantity` and field assignment (`info-economy.ts:267-314+`); `scout_field_visit` checks `state.finance.cashCents < costCents` and returns `INSUFFICIENT_FUNDS`, then charges owner hours and appends a scouting record (`info-economy.ts:569-616`); `subscribe` resolves `subscriptionDefinition` and prepays (`info-economy.ts:421-434+`); `run_strip_trial` resolves two registered varieties and charges (`info-economy.ts:719-874`). **[source-verified]**

## What is broken / missing

- `sensorId` and `subscriptionId` are absent from `input-schema-fallbacks.ts` (verified direct search), so `buy_sensor` and `subscribe` have closed generated schemas that reject the calls an A/B needs. **[source-verified]**
- `scout_field_visit` is callable: `fieldId` and `focus` are in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:683,747`). `run_strip_trial` is callable with only `fieldId`/`cropId` (catalog auto-selects varieties, default 2 years), but cannot express `varietyA`/`varietyB`/`durationYears` — those keys are absent from the fallback tables. **[source-verified]**
- No runtime probe was run (`bun` unavailable), so no observed `--seed 1` cash delta is claimed. **[environment-verified]**

## Fix

Add `sensorId`/`sensor`/`sensor_id`, `subscriptionId`/`subscription`/`subscription_id`, `varietyA`/`varietyB`/`durationYears` to `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts`.
