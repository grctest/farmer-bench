# Stage 6 - Development pacing

Do GDD-driven stage transitions change quality, pest and harvest timing instead of being
cosmetic labels?

**Status: works.**

## Source trace

- Stage ladder: `src/farmbench/engine/phenology.ts#stageForGdd` maps
  `gdd / target` through `STAGE_GDD_FRACTIONS` to planted, emergence, vegetative,
  flowering, grain fill, mature. `#stageForStandGdd` adds flower-cut and vernalization
  handling.
- Stage consumers:
  - `src/farmbench/engine/crop-zones.ts#cropWeatherStress` and
    `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` read the
    stage for stress and settlement.
  - `src/farmbench/engine/pests.ts#profileForCropState` honours susceptible stages, so
    pest pressure follows the stage rather than the calendar.
  - `src/farmbench/engine/application-constraints.ts` spray gates and the
    top-dress cutoff (`nutrient-timing.ts#isTopDressPastCutoff`) read the stage.
  - Harvest requires a `mature` stand (zoned vernalizing stands included per
    `lat.md/crops.md#Crop development`).
- Quality: `phenology.ts#dailyQualityProduct` folds the day's channels into the stand's
  cumulative quality, which harvest settlement multiplies by yield potential.

## What works

- Stage is derived from accrued thermal time, and several real gates (harvest, spray,
  top-dress, pest susceptibility) consume it. It is not cosmetic.
- Early harvest of a non-mature stand is refused, so the agent cannot skip the pacing.

## Gaps

- No new defect in this pass beyond the shared ones (L-1 horizon, L-2 solar reach,
  L-3 misleading photoperiod readout). The stage ladder itself is single-authority.

## Verdict

Exposed, reachable and consequential.
