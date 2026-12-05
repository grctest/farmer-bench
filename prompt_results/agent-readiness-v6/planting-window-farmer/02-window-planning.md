# 2. Window planning — Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified unless noted.

| Tool/schema | Registration | Handler/helper | Mutation | Night/scheduler caller | Persisted | Observation | Ledger | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| plant_field `*` (returns plantingWindow) | field-work.ts:269, `*` | createPlantingWorkOrder:498 → plantingWindowsForCrop | none at read | scheduler completion | effectData.intendedPlantingDay:1363 | plantingWindow + warnings | seed expense if bound | tools/work-order-planning.ts#plantingWindowsForCrop; engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS | source-verified | partial |
| calibrated slopes/gates | — | calibratedPlantingYieldFactor:433, calibratedPlantingSoilTempGate:453 | fitness at completion | applyPlantCompletion:796 | plantingFitness on stand | field status | yield/grade at harvest | engine/timing-curves.ts; engine/crop-completion.ts:808 | source-verified | partial |
| March→Jan conversion | — | janDayOfYearFromRunDay | — | completion:796, replant:2646/1593 | Jan-day used for tiers/final date | — | — | core/calendar.ts:243 | source-verified | pass |

Evidence: completion converts completedClock.day (March-based run day) via janDayOfYearFromRunDay before calibratedPlantingYieldFactor/finalPlantingCoverage (crop-completion.ts:794-824). Warnings vs hard gates distinct at booking: cold_seedbed warning (1220-1222), COLD_SEEDBED_ZERO_YIELD only if predictedSeedQuality≤0 (1228-1242), FROST_RISK hard gate (1341-1358), catalog-window warning non-blocking (1205-1212).

Gaps: (1) calibratedPlantingSoilTempGate live caller is crop-zones.ts:358 (warning only, `cold_seedbed:`); whole-field path never calls it — only germination≤0 blocks. Contradicts lat.md/crops.md:43 "gate exists so early cold planting is refused". Finding V28-05 (Medium). (2) intendedPlantingDay written (1363,1774) but grep-verified no engine reader; completion prices completedClock.day, so queued drift is priced silently at completion day with no revalidation warning. Finding V28-06 (Medium, shared with stage 3).
