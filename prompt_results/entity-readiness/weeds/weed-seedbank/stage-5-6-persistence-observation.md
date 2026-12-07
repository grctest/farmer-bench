# Stages 5–6: Cross-season persistence and observation/alerts

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 5 — Cross-season persistence

`weedSeedbank` is part of `FieldState` (`src/farmbench/engine/state/field-state.ts:114`),
so it is serialized with the farm snapshot and survives a tick, a phase and the year
boundary. It is re-derived every agronomy tick from persisted state, so no
in-memory-only copy exists (`agronomy.ts:1425-1436`, writeback `:1515`).

Second-season consequence is real:

- The seedbank feeds `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts:373-382`),
  which is multiplied into the crop yield expression
  (`agronomy.ts:1752-1761`) and harvested-quality paths
  (`crop-completion.ts:832`, `1219-1234`).
- Cover crops suppress it (`agronomy.ts:1432-1434`) and control passes reduce it
  (`crop-operations.ts:1678-1698`).
- Zone seedbanks are committed back into the field (`crop-zone-commit.ts:834-860`),
  so a second season inherits the first season's spatial state.

Verdict: **fully functional** for persistence; the *magnitude* of the second-season
carryover consequence is not runtime-probed.

## Stage 6 — Observation and alerts

- `scout_field` reads the persisted seedbank (`field-work.ts:771`) and publishes
  the cost-ordered ladder with a note that scouting charges no tool cost
  (`field-work.ts:977-990`).
- `weedManagementAlerts` emits `weed:{field}:seedbank` for medium/large stages with
  `severity`, `enablingTool: 'scout_field'`, `basis: 'persisted-state'`,
  `settlementInput: true`, and a separate advisory projection id
  (`src/farmbench/engine/observe-alerts.ts:2107-2146`).
- `get_field_status` exposes stage, bounded pressure, row-crop flag, hoe injury risk
  and `nextEnablingTool: 'start_work_order'` / `activationTool: 'activate_work_order'`
  when the stage is not large (`observe-views.ts:2140-2171`; `observability.ts:390-455`).

The agent can see the state, the threshold bands and the next enabling tool before
the season is lost. Verdict: **fully functional**.

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Persisted field | `FieldState.weedSeedbank` (`field-state.ts:114`) | source-verified |
| Per-tick writer | `agronomy.ts:1425-1436` → `:1515` | source-verified |
| Yield consumer | `soilMemoryYieldFactor` (`yield.ts:373-382`) → `agronomy.ts:1752` | source-verified |
| Zone commit | `crop-zone-commit.ts:834-860` | source-verified |
| Scout read | `field-work.ts:771`, ladder `:977-990` | source-verified |
| Alerts | `observe-alerts.ts:2107-2146` | source-verified |
| Status view | `observability.ts:390-455`, `observe-views.ts:2140-2171` | source-verified |
