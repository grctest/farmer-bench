# Stages 5–6: Cross-season persistence and observation/alerts

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 5 — Cross-season persistence

`herbicideCarryover` lives on `FieldState` (`field-state.ts:118`) and is serialized
with the snapshot, so it survives ticks, phases and the year boundary. It decays
every agronomy tick from persisted state (`agronomy.ts:1437-1441`, `:1516`) and is
re-read the next season.

Second-season consequence is real and graded:

- Yield: `soilMemoryYieldFactor` applies `1 - 0.1 * carryover`
  (`yield.ts:377`) inside the crop yield expression (`agronomy.ts:1752-1761`).
- Harvest grade: `crop-completion.ts:832` multiplies by `1 - 0.15 * carryover`.
- Planting: the plant-back gate refuses a too-early planting
  (`field-work.ts:302-343`).

Verdict: **fully functional** for persistence; magnitude not runtime-probed.

## Stage 6 — Observation and alerts

- `get_field_status.weedRisk` reports `carryover` and a `HERBICIDE_CARRYOVER_HIGH`
  alert with `enablingTool: 'get_crop_guide'` above 0.4
  (`observability.ts:434-444`).
- `weedManagementAlerts` emits `weed:{field}:carryover` with
  `basis: 'persisted-state'`, `settlementInput: true`
  (`observe-alerts.ts:2164-2178`).
- `scout_field` reads the field's carryover through the same field state
  (`field-work.ts:771` block) and the public status view exposes it
  (`observability.ts:934-935`).

Gap: the alert names `get_crop_guide`, but `get_crop_guide` does not consume
carryover (only `plant_field` does). The agent is told to use a tool that cannot
disclose the risk. This is HC-01 (Medium).

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Persistence | `FieldState.herbicideCarryover` (`field-state.ts:118`) | source-verified |
| Decay writer | `agronomy.ts:1437-1441` | source-verified |
| Yield | `yield.ts:377`; `agronomy.ts:1752-1761` | source-verified |
| Grade | `crop-completion.ts:832` | source-verified |
| Plant gate | `field-work.ts:302-343` | source-verified |
| Alerts | `observe-alerts.ts:2164-2178`; `observability.ts:434-444` | source-verified |
