# 06 — Development pacing

## Scope

Do GDD-driven stage transitions change quality/pest/harvest timing instead of being cosmetic labels?

## What works

The stand's `stage` returned by `stageForGdd`/`stageForStandGdd` is read by real settlement paths; it is not a cosmetic label:

- **Water stress**: `yield.ts#waterStressStageFor(cropId, stage)` maps `vegetative`/`flowering`/`grain_fill` onto stage-specific Ky bands (`V6_V12`, `VT_R1`, `R2_R5` for corn; `boot_anthesis` for small grains incl. winter wheat), and `etDeficitYieldFactor` uses that Ky to reduce yield. A stage change therefore changes the water-stress price.
- **Crop coefficient / ET**: `cropCoefficient(cropId, stage)` feeds the ET demand (`etWaterQualityFactor`) that sets the daily water-quality channel.
- **Pest profile**: `pestPressureComponents` is given `stage` and zeroes a non-susceptible stage; `profileForCropState` uses the stage.
- **Kill gates**: `evaluateCropKillGates` takes `stage` (frost hardiness/emergence/vegetative, flowering heat, `mature` exemption).
- **Harvest**: `crop-completion-harvest.ts` requires `stand.stage === 'mature'` (and `registry-work-order-harvest.ts` matures via `stage === 'mature'`); `daysBeforeMaturityForStand` reads the stand's own GDD history to price early lifting.
- **Stage boundaries** are shared and mounted in the guide: `STAGE_GDD_FRACTIONS` (vegetative 0.15, flowering 0.5, grain_fill 0.7, mature 0.95) and `get_crop_guide.stages` (248/825/1155/1568 GDD for winter wheat).
- The planting-to-stage link is real: the stand's `plantingDay` is the completion day and its `gddAccrued`/`stage` move with the field's actual daily temperature (probe trace; see `verification.md`).

## What is broken or missing for an agent

1. **For the only light-paced crop the stage transitions never happen.** From a legal winter-wheat sowing date the stand never leaves `vegetative` within the 365-day horizon (`gddAccrued` stays far below the 825-GDD flowering threshold and the 1,568 mature threshold). So the "pacing" consequences above are real in code but unreachable for the light-sensitive stand. For day-neutral crops the stage transitions happen but respond to heat alone (no photoperiod, and no solar scaling — see [03-gdd-accumulation.md](03-gdd-accumulation.md)).
2. **The published `predictedFloweringDay` ignores the light/thermal pace.** `createCropStand` and `advanceCropStandTick` recompute `predictedFloweringDay` with `predictedFloweringDayFor({ plantingDay, gddTarget })`, which uses a constant `CALIBRATED_DAILY_GDD = 12` and no vernalization, photoperiod or solar. The field status also publishes `gddCurve.dailyDemandGdd = 12`. An agent comparing the forecast date with real progress will see it drift by months; the doc labels it advisory but there is no machine-readable "basis" flag (the observation does mark it advisory elsewhere).
3. **The stage-gated water-stress mapping is keyed on `stage` strings that only some crop groups have.** `waterStressStageFor` covers corn, soybean, potato, sugar_beet, alfalfa, canola, sunflower, sorghum, dry_bean, pumpkin, cut flowers and `small_grain` (winter wheat). Crops like oats/barley map to `small_grain` only via `waterStressCropIdFor`; a new light-sensitive crop added to the catalog would fall back to the crop's overall Ky (no stage pacing).

## Evidence

- Source: `src/farmbench/engine/yield.ts#waterStressStageFor`, `#kyForCropStage`, `#etDeficitYieldFactor`; `src/farmbench/engine/agronomy.ts` (`cropCoefficient`, `pestPressureComponents`); `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`; `src/farmbench/engine/crop-completion-harvest.ts` (mature gate); `src/farmbench/engine/phenology.ts#stageForGdd`, `#STAGE_GDD_FRACTIONS`, `#predictedFloweringDayFor`, `#daysBeforeMaturityForStand`.
- Runtime probe: the day-by-day trace in `verification.md` shows the stand stage from planting to day 365.
- Docs: `lat.md/crops.md` (Crop development; Yield and harvest; Harvest grading and settlement).

## Fix

- Either calibrate a light-sensitive crop that can actually reach `flowering`/`mature` inside 365 days (see F-01) or extend the winter-wheat horizon; only then do the staging consequences reach the light-paced farmer.
- Replace the fixed `CALIBRATED_DAILY_GDD` projection with the stand's realized GDD rate (and supply the same basis flag the observation already uses for forecasts), or mark it explicitly `advisoryOnly` in the field record.
