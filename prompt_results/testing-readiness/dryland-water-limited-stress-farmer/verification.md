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

## Enhancement pass

### Re-verified (source-verified)

- WLF-01: `engine/yield.ts:180` (`export const waterStress = waterStressFactor`),
  helper at `:94`, live ET path `etDeficitYieldFactor` at `:308` with consumers
  `engine/agronomy.ts:230,236`; `validity/authority-map.ts:136-141` still marks
  it `advisory-no-caller`; `lat.md/crops.md:35` still calls it advisory.
- WLF-02: `engine/soil.ts:667` returns a 0..1 depletion index. Consumers:
  `engine/automation.ts:544`, `tools/registry/observability.ts:872-883` and,
  newly recorded, `engine/agronomy.ts:1942` (`legacyWaterQuality`).
- WLF-03: still Needs-runtime; no run was authorized.

### Not re-verified

- No runtime, test runner, provider or lat CLI was executed (brief constraint).
  Irrigation settlement, frost protection, prevented planting and dryland
  profitability remain unmeasured.
- The long helper-line citations in the stage documents were spot-checked for
  `water-rights.ts` (acquireWaterRight:222, wellCapacityMm:283,
  checkIrrigationFeasibility:640, irrigationVolumeLitres:774,
  irrigationEnergyCostCents:800, irrigationStageWeight:839,
  pivotUniformityFactor:883, winterisationStatus:959, burstPipeOutcome:991,
  frostPlantingGate:1230, frostProtectionOutcome:1335),
  `water-operations.ts:417,637`, `sensor-irrigation.ts:197`,
  `variable-irrigation.ts:136`, `infrastructure-assets.ts:1216` and
  `tools/registry/water.ts:111,246,448`; all matched.

### Read/grep queries used

- `grep export function waterStress|waterStressFactor|etDeficitYieldFactor` in `engine`.
- `grep waterStressFactor` and `grep etDeficitYieldFactor` over `src/farmbench`.
- `grep waterStress\(` over `src/farmbench`.
- `grep export function (acquireWaterRight|...|frostProtectionOutcome)` in `engine/water-rights.ts`.
- `grep export function (advanceWaterOpsNight|setDrainageOutlet)` in `engine/water-operations.ts`.
- Reads: `engine/agronomy.ts:1920-1959`; `engine/soil.ts:650-694`;
  `validity/authority-map.ts:125-154`; `lat.md/crops.md:1-70`;
  `tools/registry/observability.ts:855-899`; `tools/registry/water.ts:100-119,240-254,440-454`.

### Evidence-class summary

source-verified 2 findings (WLF-01, WLF-02 corrected); needs-runtime 1 (WLF-03);
runtime-probed 0; committed-artifact 0; historical 0. Runtime not re-probed.
