# Verification: dryland / water-limited stress

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. **Runtime: not re-probed.** No run, test, provider or lat CLI was
executed.

## What was verified (source-verified)

- Water-rights helpers exist at their cited locations
  (`engine/water-rights.ts`): `acquireWaterRight:222`, `wellCapacityMm:283`,
  `checkIrrigationFeasibility:640`, `irrigationVolumeLitres:774`,
  `irrigationEnergyCostCents:800`, `irrigationStageWeight:839`,
  `pivotUniformityFactor:883`, `winterisationStatus:959`, `burstPipeOutcome:991`,
  `frostPlantingGate:1230`, `frostProtectionOutcome:1335`.
- Registry tools exist: `get_water_status` (`tools/registry/water.ts:111`),
  `buy_water_right` (`:246`), `test_well` (`:448`), `manage_water_ops`
  (`tools/registry/water-operations.ts:87`).
- `advanceWaterOpsNight` (`engine/water-operations.ts:417`) and
  `setDrainageOutlet` (`:637`) exist; `sensorIrrigationAdvice`
  (`engine/sensor-irrigation.ts:197`) and `setVariableIrrigation`
  (`engine/variable-irrigation.ts:136`) exist.
- `infrastructureBlocksField` (`engine/infrastructure-assets.ts:1216`) is read
  by the scheduler (`engine/scheduler/index.ts:894,1157,1627,1707`).
- `etDeficitYieldFactor` (`engine/yield.ts:308`) is the live yield path;
  `yield.ts#waterStress` (`:180`) is advisory; `soil.ts#waterStress` (`:667`)
  is a depletion read.
- `preventedPlantingCentsForCrop` is exported from `engine/insurance-engine.ts`
  and consumed by `tools/registry/insurance.ts:679`.
- `availableToolsForState` gates tools (`runner/dispatcher.ts:514`).
- `frostPlantingGate` has a live caller
  (`tools/registry-work-order-planting.ts:137`); `frostProtectionOutcome` is
  called at `engine/water-operations.ts:446`; winterisation is read by
  `engine/agronomy-field-weather.ts:263` and observation views.

## What was not verified

- Actual water-right purchase, annual-limit draw-down, well flow, clogged-pivot
  uniformity, energy cost, frost protection cap, burst-pipe charge, tile
  install, power failure, prevented-planting payout, or yield reduction.
- Whether a dryland year is economically survivable (requires a run).

## Queries used

- `grep` over `src/farmbench` for the water-rights symbol list in the prompt.
- `grep` for `buy_water_right|test_well|get_water_status|manage_water_ops|advanceWaterOpsNight|sensorIrrigationAdvice|setVariableIrrigation|install_tile|setDrainageOutlet|infrastructureBlocksField|preventedPlantingCentsForCrop|waterStress|etDeficitYieldFactor`.
- `grep` for `frostPlantingGate` and `infrastructureBlocksField`.
- `grep` for `export function waterStress` in `engine/soil.ts` and `engine/yield.ts`.

## Evidence summary

Every prompt-named water/drainage/power helper exists at its cited module, with
live callers for the frost and infrastructure paths. The yield-stress claim is
partly stale: only the ET-deficit path is live. Economic survivability is
unverified.
