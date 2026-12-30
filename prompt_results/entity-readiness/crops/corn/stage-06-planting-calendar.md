# Stage 6 — Planting calendar: right, too early, too late

**Outcome:** partially functional (source-verified). Planting date, soil-temp gate, final
planting void, crusting/replant and insurance coverage all bind; **the calibrated
planting curve disagrees with the published catalog optimum and drops the early-date
penalty on the whole-field path (F-04, High)**.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Catalog window Apr 15–Jun 5, optimal Apr 25–May 20; RMA final planting day 151 | source-verified | `crops/corn.json`; `engine/calibrated-finance.ts#RMA_CROP_PROFILES.corn.finalPlantingDay`; `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | pass |
| `PLANTING_SLOPES.corn`: optimal day 121, 0.004 early / 0.009 late, 10 °C gate | source-verified | `engine/timing-curves.ts#PLANTING_SLOPES.corn` | pass |
| `calibratedPlantingYieldFactor` used at whole-field planting settlement | source-verified | `engine/crop-completion.ts` (calibrated helper chosen whenever `calibratedCrop !== null`) | pass |
| `calibratedPlantingYieldFactor` has no early-date penalty; calibrated optimum 110–125 vs catalog 115–140, late tier from 131 | source-verified | `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn`, `#calibratedPlantingYieldFactor` | **F-04 (High)** |
| Whole-field vs zoned planting date curve diverge (calibrated vs `plantingDateYieldFactor`) | source-verified | `engine/crop-completion.ts`; `engine/crop-zones.ts#plantZone` | **F-04 (High)** |
| `calibratedPlantingSoilTempGate` + `soilTemperatureGate` | source-verified | `engine/timing-curves.ts#calibratedPlantingSoilTempGate`; `engine/crop-zones.ts` | pass |
| `finalPlantingCoverage` + `FINAL_PLANTING_VOID_FACTOR` 0.7 applied when planted after day 151 | source-verified | `engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `engine/crop-completion.ts` (`lateInsuranceFactor`) | pass |
| Low soil temperature reduces germination/emergence rather than silently passing | source-verified | `engine/crop-completion.ts` (`germinationFactor`, `coldTolerance`); `catalog/seed-populations.ts` | pass |
| Replant work order rebinds seed, labour and machine and produces a new stand | source-verified | `tools/registry-work-order-planting.ts` (`REPLANT_REQUIRED` + `replant:true` path, `applyPlantCompletion`); `engine/scheduler/work-orders.ts` | pass |
| Prevented-planting / insurance paths share the same final planting day | source-verified | `engine/calibrated-finance.ts#preventedPlantingFactor`; `tools/registry-work-order-harvest.ts` (prevented acres reason) | pass |

## End-to-end trace

- **Tool**: `plant_field` (`field_work`, `*`); reads via `get_crop_guide` and
  `get_field_status`.
- **Handler**: `createPlantingWorkOrder` checks trafficability, residual herbicide
  plant-back, crop occupancy, replant state and constructs the work order with seed rate
  and optional `variety`/`finalPlantingOverride`; `applyPlantCompletion` computes the
  fitness factors.
- **Engine mutation**: `plantingFitness = calibratedPlantingYieldFactor × (1 − 0.15 ×
  herbicideCarryover) × unharvestedCarryover`, multiplied by a 0.7 void factor after the
  RMA date; `seedQuality` from germination + soil temp; stand created by
  `createCropStand`.
- **Scheduler/Night**: the work order completes via `runTick`/scheduler completion.
- **Persisted state**: `cropStand.plantingDay`, `plantingFitness`, `gddTarget`,
  `varietyId`, `populationFactor`, `emergedPlantsPerAcre`; `fieldHistory`.
- **Observation**: `get_crop_guide` publishes planting window, optimal window, final
  planting day and calibrated late-tier note; `get_field_status` publishes planting
  fitness, establishment factors and replant recommendation.
- **Ledger/NAV**: seed cost at input purchase and planting completion; seed inventory
  NAV; prevented-planting indemnity tracked in insurance.
- **Invariants**: planting window and final-planting override are pure; prevented acres
  cannot be harvested and indemnified (gate at harvest booking).

## Finding

- **F-04 (High)**: `calibratedPlantingYieldFactor` is the whole-field settlement curve and
  only applies late tiers; it returns 1 for any day before 131, so early planting has no
  date penalty, and the optimum (Apr 20–May 5) contradicts the catalog optimum (Apr 25–
  May 20). The zoned path uses the legacy `plantingDateYieldFactor` with the 0.004/day
  early slope and 0.009/day late slope, so the same planting day settles differently by
  field shape. See [findings-and-fixes.md](findings-and-fixes.md).
