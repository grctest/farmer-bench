# Gate 2 — Immediate and stateful

Verdict: **Functional (with the zoned-path caveat in F2).** Every prompt
omission writes a first persisted mutation on the stand, field, seedbank, soil
or grain/straw lot: frost kill and planted stand failure, crust thin-stand,
water-stress Ky telemetry and yield, denitrification/compaction, infection
pressure (missing for oats, F3), grain/straw lot and wet-holding clock.

Run identity for every row: seed `1`, ruleset `standard`, canonical `standard`
opening (`F-001`, 40 ac, two realism zones), observability `full`, livestock
detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon. Evidence `source-verified`; catalog
`committed-artifact`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `fertilise_field`, `irrigate_field`, `scout_field`, `spray_field`, `store_grain`, `manage_storage`, `plant_intercrop`, `terminate_intercrop` — all via `TOOL_REGISTRY` and `exportToolSchemas`. |
| Registration and availability predicate | `TOOL_REGISTRY` immutable superset; `availableToolsForState` phase/domain filter; plant/harvest `*`; storage `M/A/E`. |
| Handler | `createPlantingWorkOrder` → `createZonedPlantingWorkOrder`/`plantZone` (zoned) or `applyPlantCompletion` (whole-field); `createHarvestWorkOrder` → `applyHarvestCompletion`; `applyFertilizerWorkOrder`; `applyIrrigateCompletion`; `applyZoneDECommit`. |
| Engine mutation | First persisted mutation per omission: `cropStand.stage='failed'` / `deathCause='frost'` (`evaluateCropKillGates`); `crustLossPct` + `emergedPlantsPerAcre` (`plantZone`/`applyPlantCompletion`); `etDeficitFactor`/`waterStressKyStage` + `biologicalYieldPerAcre` (`advanceCropStandTick`); `soil.nitrogenKgHa` drop (`dailyDenitrificationLossKgHa` / `applyCropNutrientUptake`); `field.compaction` (`compactionAfterPass`); `field.weedSeedbank` (`advanceWeedSeedbank`); `infectionPressure` (empty for oats, F3); grain lot (`inv:` `productId:'oats'`, `moisturePct`, `testWeight`, `grade`, `wetHoldingHours`) and `productId:'straw-bedding'` lot; `harvestSummary`. |
| Scheduler / Night caller | `runTick` (`engine/tick.ts`) drives `agronomy` (`createAgronomySystem`), `scheduler` (`scheduler/index.ts`), `markets` (`market-system.ts` Night storage pass), then `observe`. |
| Persisted state | `field.cropStand` / `field.soil` / `field.compaction` / `field.weedSeedbank` / `field.fieldHistory`; `inventory` lots; `workOrders[].effectData`; `ledger`. |
| Observation / alert | `get_field_status`, `buildObservation`: replant/crust/population-gap/frost/water-stress/lodging/standing-shatter alerts; `WET_HOLDING_LIMIT` notice; `storageAerationAlerts`. |
| Recovery action | `plant_field {replant:true}`, `spray_field`, `fertilise_field`, `irrigate_field`, `manage_storage` (aerate/dry_batch), `harvest_field`, `terminate_crop`. |
| Buyer / disposal gate | Not yet; lots only after harvest via `settledLotPriceCents`/`effectiveGradeForLot` (gate 8). |
| Ledger / NAV settlement | First mutation is a state change only unless the action itself posts (fertiliser, spray, planting seed expense, work-order cost); `assertStateInvariants` runs each tick. |
| Exact source symbol | `crop-kill-gates.ts#evaluateCropKillGates`, `crop-kill-gates.ts#frostKillGate`, `phenology.ts#advanceStandDayWithClimate`, `crop-zones.ts#plantZone`, `crop-completion.ts#applyPlantCompletion`, `crop-completion-harvest.ts#applyHarvestCompletion`, `soil.ts#dailyDenitrificationLossKgHa`, `soil-grading.ts#compactionUplift`, `pests.ts#advancePestPressure`. |
| Evidence class | `source-verified`. |

## State receipts

- **Frost kill:** `crop-kill-gates.ts#frostKillGate` → `frostKillFactor`. For
  oats hardiness `-5 °C`; `-7.2 °C` drives the factor to 0 → stand `stage:'failed'`,
  `deathCause:'frost'`.
- **Planting-time frost stand failure:** `plantingFrostStandFails` (seeded on
  `planting.frost`) stamps `frostStandFailed` on the order. Whole-field path
  thins `populationFactor` by `1 − failedStandRisk`; zoned path sets
  `seedQuality = 0` and `standStatus='failed'` (difference described in F2).
- **Crust / thin stand:** `crustingEmergenceLossFraction` writes
  `crustLossPct` and `emergedPlantsPerAcre`; `replantTriggered('oats', …)` uses
  the published 1,054,000 threshold and day-130 deadline.
- **Water stress:** `etDeficitYieldFactor` + `WATER_STRESS_KY.small_grain`
  persist `etDeficitFactor`, `waterStressKyStage`, and lower
  `biologicalYieldPerAcre`.
- **Waterlogging / N:** `dailyDenitrificationLossKgHa` and
  `applyCropNutrientUptake` mutate `soil.nitrogenKgHa` (and `cumulativeBetaUptake`
  the demand); the soil pool is persistent.
- **Compaction / seedbank:** `compactionAfterPass` → `field.compaction`;
  `advanceWeedSeedbank` → `field.weedSeedbank`.
- **Harvest:** `harvestToInventory` mints the `bu` grain lot with
  `testWeight ≈ 30–36` (derived from the 32 lb/bu band) and the `straw-bedding`
  lot when `straw_yielding`.

## Coverage caveats

- The zoned path's immediate frost-stand outcome differs from the whole-field
  path (F2); the first persisted mutation (`standStatus='failed'`) is still
  stateful, just harsher.
- The disease `infectionPressure` first mutation cannot occur for oats (F3).
