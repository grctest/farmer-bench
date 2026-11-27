# Stage 1 — Orientation

Question: does the agent see grid state, fuel and automation rules?

## Design intent

`lat.md/land-water.md#Farm utilities` names `report_grid_outage` and `get_power_status` as the power seam; `lat.md/tool-catalog.md#Info, compliance, and systems` places operations tools in the operations domain.

## What works (source-verified)

- `src/farmbench/tools/registry/operations.ts#get_power_status` (order 80, phase `*`, `:993-1044`) returns `power` (including `gridUp`, `generatorKw`, `generatorFuelL`, `outageDaysRemaining`, `cause`), `available: powerAvailable(state)`, `installedSwitchConditionPct`, `lowReserveAlert`, `loadWithinBackup`, `totalLoadKw`, `labour`, service/condition alerts and a dual-purpose advisory `standaloneSurplus` (`:1023-1043`).
- `src/farmbench/tools/registry/operations.ts:950-961` publishes automation total load kW, backup capacity kW and labour within the same status block.
- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.power` with `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL` (`:1964-1969`) and `externalities.environmentalQuality.powerContinuityCents` (`:1986-1993`).
- Generator purchase/transfer is exposed through `buy_automation` (`operations.ts:848`) and refuelling through `refuel_generator` (`infrastructure.ts:642`), both with closed schemas in `input-schema-fallbacks.json`.

## What is broken / missing for an AI agent

- `get_power_status` reports `lowReserveNights` and a `standaloneSurplus` computed from a **caller-supplied** `generatedKwh`; that number is explicitly advisory (`operations.ts:1035-1041`) and cannot be used to predict settlement without `settle_power_export`.
- `powerAvailable` is a boolean; the rule-level check also depends on `automationLoadWithinBackup` (`automation.ts:545`), which is published as `loadWithinBackup` only in the *other* operations entry (`:952`), not repeated in the `get_power_status` data block shown at `:1023-1043`. An agent reading only that block cannot see why a rule would still skip on a fueled generator.

## How to fix

- Add `loadWithinBackup` and `automationLoadKw` to the `get_power_status` data block and label `standaloneSurplus` as advisory in the response.
