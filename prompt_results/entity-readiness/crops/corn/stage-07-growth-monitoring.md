# Stage 7 — Growth and monitoring

**Outcome:** partially functional (source-verified). The live growth path is complete
and observable; a documented secondary advance helper has no caller (F-05).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| `createCropStand` opens a corn stand with target GDD, base/upper temps and yield potential | source-verified | `engine/phenology.ts#createCropStand`; `engine/crop-completion.ts` | pass |
| `gddForDay` computes Celsius degree-days with base 10 / upper 30 | source-verified | `engine/phenology.ts#gddForDay` | pass |
| `stageForGdd` / `stageForStandGdd` map planted → emergence → vegetative → flowering → grain_fill → mature | source-verified | `engine/phenology.ts#stageForGdd`, `#stageForStandGdd`, `#STAGE_GDD_FRACTIONS` | pass |
| `effectiveGddForDay` applies vernalization/photoperiod/solar gating (neutral for corn) | source-verified | `engine/phenology.ts#effectiveGddForDay`, `#solarGddModifier`; `engine/agronomy.ts` | pass |
| `advanceCropStandTick` advances stand and folds the daily quality product | source-verified | `engine/phenology.ts#advanceCropStandTick` (called from agronomy/`advanceStandDayWithClimate`) | pass |
| `advanceStandDayWithClimate` documented helper | source-verified | `engine/phenology.ts#advanceStandDayWithClimate` — declaration only, zero callers | **F-05 (Low)** |
| `dailyQualityProduct` is the geometric stage-gated quality fold | source-verified | `engine/phenology.ts#dailyQualityProduct` | pass |
| `predictedFloweringDayFor` projection at fixed mean GDD/day | source-verified | `engine/phenology.ts#predictedFloweringDayFor`; `tools/registry/observability.ts` (`floweringProjection`, advisory) | pass |
| Field status publishes population, stage, predicted flowering, water/N stress and next enabling tool | source-verified | `tools/registry/observability.ts#getFieldStatus`; `engine/observe-alerts.ts#fieldDecisionProjection` | pass |

## End-to-end trace

- **Tool**: `get_field_status` (`observe`, `*`); `get_crop_guide`; `get_observation`.
- **Handler**: `getFieldStatus` reads `field.cropStand`, `predictedFloweringDay`,
  `emergedPlantsPerAcre`, `targetPlantsPerAcre`, stress diagnostics and alerts.
- **Engine mutation**: `engine/agronomy.ts#createAgronomySystem` runs the per-tick pass:
  `quarterlyCropGdd` → `effectiveGddForDay` → `advanceCropStandTick` →
  `gddAccrued`, `stage`, `qualityHistory` (`dailyQualityProduct`).
- **Scheduler/Night**: the agronomy system runs each tick; Night closes the day's
  quality record.
- **Persisted state**: `cropStand` (stage, gddAccrued, gddTarget, plantingDay,
  plantingYear, cumulativeQuality, qualityHistory, predictedFloweringDay,
  emergedPlantsPerAcre, infectionPressure, leafWetnessHours, etDeficitFactor).
- **Observation**: `get_field_status` returns each of these plus `floweringProjection`,
  `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk`, replant recommendation
  and water-stress diagnostics (`waterStressKyDiagnostics`).
- **Ledger/NAV**: growing crop is an inventory/valuation asset; NAV via scoring.
- **Invariants**: stand history/quality bounds and harvest summary invariants.

## Finding

- **F-05 (Low)**: `advanceStandDayWithClimate` is exported and documented in the prompt
  but never called; the live advance runs through `advanceCropStandTick`.
