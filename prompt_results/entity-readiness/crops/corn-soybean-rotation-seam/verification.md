# Verification - corn-soybean rotation seam

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md` in full.
- Source anchors: `engine/field-history.ts` (`withFieldHistory`,
  `withFieldHistoryOncePerCropYear`, `cropHistorySequence`, `yearsSinceHistoryCrop`,
  `rotationAcceptance`, `plantingRotationQuality`, `withPlantingHistoryQuality`),
  `engine/yield.ts` (`consecutiveCornSeasons`, `continuousCornYieldFactor`),
  `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`,
  `engine/nutrient-demand.ts#cropNitrogenFixationFraction`,
  `engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).
The two-cycle repeatability run was not executed.

## Result
Overall **Partially functional**; history, penalty and nutrient posting are
source-verified; the rotation establishment helper is unwired and the credit is flat.
