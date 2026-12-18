# Stage 1 — Orientation

Question: does the agent see grid state, fuel and automation rules?

## What works

- **source-verified** `get_power_status` is registered at order 80 in
  `src/farmbench/tools/registry/operations.ts:973-1043` (phase `*`). It returns the raw
  `PowerState` (`power`, or `null`), `available` from `powerAvailable`, `generatorKw`,
  `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveNights`,
  `lowReserveAlert` (`lowGeneratorReserveAlert`), `exportQuote`, `outageHazard`
  (background roll probability/days), `lastNightExecutions` (last Night's rule and asset
  executions) and an optional `standaloneSurplus` for a hypothetical `generatedKwh`.
- **source-verified** `get_machinery_status` is registered in
  `src/farmbench/tools/registry/machinery.ts:638`, so the fleet's condition/service state is
  readable next to the power seam.
- **source-verified** the observation projects `infrastructure.power` from persisted state in
  `src/farmbench/engine/observe-views.ts:2898-2916`: `gridUp`, optional `cause`,
  `outageDaysRemaining`, `generatorFuelL`, `generatorKw`, `autoTransfer`,
  `installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation` and
  `pausedAutomationAssetIds` from `pausedAutomationAssetsForState`.
- **source-verified** the observation's named-deadline list includes `power:outage_end` with
  the projected restore day inside the 60-day horizon
  (`src/farmbench/engine/observe-alerts.ts:939-965`, `NAMED_DEADLINE_HORIZON_DAYS` at
  observe-alerts.ts:295), and a high-severity `power:outage` alert with
  `enablingTool: get_power_status` (`observe-alerts.ts:1713-1722`).
- **source-verified** `get_automation_status` (operations.ts:875-929) publishes rules,
  `ruleAssets`, `assetEffects`, assets with condition/service-due flags, `totalLoadKw`,
  `backupCapacityKw`, `loadWithinBackup`, the service projection and condition alerts.

## Gaps

- **source-verified** `get_power_status` does not publish `pausedAutomation`/paused rule
  ids, a projected fuel-exhaustion day, or the transfer-switch/infrastructure failure
  reason. `lowReserveAlert` only exists below two nights, and `generatorReserveHours` is
  only in the observation (and is dimensionally wrong — see 03-fuel-burn.md).
- **source-verified** `outageHazard.annualProbability` is `GRID_OUTAGE_ANNUAL_PROBABILITY`
  0.25 (`src/farmbench/engine/events.ts:93-97`), while the catalog `power_outage` event is
  0.20 (`catalog/data/events/events.json:302-309`) and lat.md `weather#Seed and rate
  authority` publishes 0.20. The same tool's note calls the background roll a "nightly
  draw", but events.ts:1246-1255 picks one seeded day per year and rolls once.
- **source-verified** the declared observation type for `infrastructure.power` lists only
  `gridUp`, `cause`, `outageDaysRemaining` and `generatorFuelL`
  (`src/farmbench/engine/observe.ts:3173-3178`) while the projection returns eight more
  fields. Typed consumers cannot rely on the pause/reserve readout even though the runtime
  carries it.
- **source-verified** the `power:outage` alert message always says "refuel_generator", even
  when `generatorKw` is 0 and `refuel_generator` would answer `UNKNOWN_ID`
  (`infrastructure.ts:780-787`); `get_power_status`'s top-level `enablingTool` is
  `settle_power_export`, which is unrelated to an outage.

## Fix

- `src/farmbench/tools/registry/operations.ts` (`get_power_status`): add
  `pausedAutomation: pausedAutomationAssetsForState(state)`, `pausedRuleIds` (join rules to
  bound assets), `fuelExhaustionDay` from `generatorNightFuelLitres`, and
  `backupReason` (`generator_failed` / `switch_worn` / `capacity_short` / `no_fuel`).
- `src/farmbench/engine/observe.ts:3173-3178`: extend the power observation interface to
  the projected fields.
- `src/farmbench/engine/observe-alerts.ts:1719`: choose `refuel_generator` only when a
  generator exists, otherwise `buy_automation` or `register_infrastructure_asset`; set the
  status tool's own `enablingTool` to `refuel_generator`.
