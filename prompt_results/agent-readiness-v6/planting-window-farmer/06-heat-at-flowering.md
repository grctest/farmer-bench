# 6. Heat at flowering — Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| (no dedicated heat tool; via get_field_status predicted flowering) | observability:458 | predictedFloweringDayFor:23 (plantingDay + round(gddTarget*fraction/dailyGdd)) | read | createCropStand:396, advance:658 | stand.predictedFloweringDay | field observation/guidance | none at read | engine/phenology.ts#predictedFloweringDayFor:23, #createCropStand:371, #gddForDay:426, #stageForGdd:452, #stageForStandGdd:575, #vernalizationProgress:966, #photoperiodFactor:998, #dailyQualityProduct:727, #solarGddModifier:1090 | source-verified | pass observability |
| flowering heat loss | — | floweringHeatYieldFactor (timing-curves:699) called in agronomy:1755 only when stage==='flowering' with hot-day count (night phase increments:1750-54) + heat-dome multiplier:1761-73 | dailyQualityProduct folds into cumulative quality | createAgronomySystem:1151 tick | stand quality product | quality in field status | graded lot yield/grade at harvest via harvestGrade/yieldPotential (lat crops) | engine/agronomy.ts:1746-1774; engine/phenology.ts#dailyQualityProduct:727 | source-verified | partial |

Effect is not cosmetic: factor enters per-tick quality product consumed at harvest valuation (lat crops#Crop development). Same persisted quality reaches sale via lot grade (effectiveGradeForLot/settledLotPriceCents in stage 7 of prompt 30 trace; for 28, harvest lot carries grade).

Gap: heat factor applied only on ticks where stage is exactly 'flowering' at that tick and tMax>threshold; a stand transiting flowering between ticks or soybean requiring >3 hot days (FLOWERING_HEAT_RULES timing-curves:638ff) may miss/undercount — source-verified conditional, not proven defect without runtime. Predicted flowering uses fixed CALIBRATED_DAILY_GDD=12 (phenology:14) regardless of actual weather/vernalization, so forecast date can drift from actual stage onset used by heat gate. V28-09 (Low/Medium advisory-vs-live mismatch).
