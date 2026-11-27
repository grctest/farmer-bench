# Findings and fixes: Canola/rapeseed (spring type) (`canola`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-CAN-01 - Legacy optimal planting day is about a month before the catalog optimum

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.canola.optimalDay = 67 (Jan DOY ~Mar 8) while the adjacent comment says "midpoint DOY 67 (Apr 8)" and catalog/data/crops/canola.json optimal window is Apr 1-15 (DOY 91-105). canola has no calibrated group (calibratedPlantingCropForCrop returns null), so plantingDateYieldFactor applies a 0.003/day penalty inside the published optimum (DOY 91 => ~7.2% loss).

**Fix**: Set optimalDay to 98 (Apr 8) and add a cross-reference test asserting the slope optimum lies inside the catalog optimal window.

**Regression scenarios**: Positive: an Apr 8 planting gets factor 1. Negative: a Mar 15 or Apr 30 planting is penalised in the right direction.

## F-CAN-02 - Legume credit exclusion is correct but Ky drought response is absent

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS contains only canola and is consumed by refinedRotationQualityFactor - negative claim is source-verified. However WATER_STRESS_KY has no canola entry and waterStressCropIdFor returns undefined, so etWaterQualityFactor applies no Ky overlay.

**Fix**: Keep the legume exclusion; add an explicit canola Ky band so drought at flowering is priced deliberately.

**Regression scenarios**: Positive: soybean predecessor grants no legume bonus; a flowering ET deficit cuts yield. Negative: an oilseed flag cannot create a legume credit.

## F-CAN-03 - Oilseed harvest moisture ceiling uses grain default 15.5%

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/crop-quality.ts#grainMoistureBandsForCrop filters handling_class === "grain"; canola is "oilseed" (50 lb/bu, ideal 8-9%, severe 13%) in catalog/data/grain-handling.json.

**Fix**: Include oilseed profiles in grainMoistureBandsForCrop and use the 13% severe gate as the harvest ceiling.

**Regression scenarios**: Positive: a 12% canola lot is graded wet. Negative: an 8.5% lot is not docked.

## F-CAN-04 - Pollination and pounds/bushel settlement not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: bees.ts#POLLINATION_EFFECT_SENSITIVITY.fs25_boosted = 0.5 with a live hivePollinationFactor caller in crop-completion.ts; observability publishes pollination status. No fixed-seed probe measured paid-hive ROI or 1,050 cents/bu realisation.

**Fix**: Probe with/without a hired hive at flowering and assert yield cash delta exceeds hive cost.

**Regression scenarios**: Positive: hives raise realised yield. Negative: a caller label claiming hives without a booked contract does not.
