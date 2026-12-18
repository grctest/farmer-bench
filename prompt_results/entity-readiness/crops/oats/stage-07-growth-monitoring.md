# Stage 7 — Growth and monitoring (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_field_status` and `get_observation` publish stand stage, GDD accrued/target, population, predicted flowering, water/N stress, Ky diagnostics, hail/frost/heat damage and next enabling tools. | `observability.ts#getFieldStatus` ~700–950; `observe.ts#buildObservation`; `observe-views.ts` ~3850 | source-verified |
| Reachable | Stand creation occurs at planting completion (whole-field and zoned) with catalog-derived GDD base/target and valuation terms. | `phenology.ts#createCropStand` (442); `crop-completion.ts` ~1122; `crop-zone-commit.ts` ~812/887 | source-verified |
| Executed | `advanceCropStandTick` is the live per-day authority (called by `crop-completion.ts` 1896 and `crop-zones.ts` 821). The prompt-named `advanceStandDayWithClimate` is test-only and has no production caller, consistent with the prompt note. | `phenology.ts#advanceCropStandTick` (700), `#advanceStandDayWithClimate` (1212, no callers); `agronomy.ts` per-tick pass | source-verified |
| Effective | `gddForDay`, `stageForGdd`, `stageForStandGdd`, `solarGddModifier`, `effectiveGddForDay`, `photoperiodFactor` are current stage authorities; maturity requires 1,100 GDD at 4.4 °C base. | `phenology.ts#gddForDay` (508), `#stageForGdd` (534), `#stageForStandGdd` (650), `#effectiveGddForDay` (1147), `#solarGddModifier` (1186), `#photoperiodFactor` (1095) | source-verified |
| Effective | `vernalizationProgress` is correctly irrelevant for oats: `vernalization_included:false` and `photoperiodResponseClassForStand` returns `day_neutral`. | `oats.json#gdd.vernalization_included`; `phenology.ts#stageForStandGdd` 665–673; `agronomy.ts#photoperiodResponseClassForStand` 293–299 | source-verified |
| Effective | `dailyQualityProduct` is stage-gated and folds stress into a persistent geometric daily product; `yieldPotential × cumulativeQuality` is the settlement basis. | `phenology.ts#dailyQualityProduct` (831); `yield.ts#biologicalYield`; `crop-completion-harvest.ts` biological yield | source-verified |
| Effective | `predictedFloweringDayFor` publishes an advisory date; anthesis p10/p50/p90 and frost-margin projections are advisory observability views, not settlement. | `phenology.ts#predictedFloweringDayFor` (22), `#projectedAnthesisDayPercentiles`, `#frostEscapeProjectionFor`; `observability.ts` 713–722 | source-verified |
| Observable / recoverable | A lagging stand is visible via `emergedPlantsPerAcre`/`targetPlantsPerAcre`/`populationFactor`; approaching boot–anthesis drought is visible via `waterStressKyStage` and `waterStressKyDiagnostics`; alerts enable `irrigate_field`/`replant`. | `w3-read-tools.ts#establishmentBlockFor` (85); `observability.ts` 910–950; `agronomy.ts#waterStressKyDiagnostics` (205) | source-verified |
| Settled | Standing-crop value scales by `gddAccrued/gddTarget` capped at 1; failed/non-annual stands value zero; included in NAV holding mark. | `crop-valuation.ts#growingCropValueCents`; `scoring.ts#scoreFarmRun`; `state/nav.ts#navFor` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 1,100 GDD @ 4.4 °C drives stage | source-verified | `oats.json`, `phenology.ts#gddForDay/#stageForStandGdd` |
| no vernalization / day-neutral | source-verified | `oats.json`, `agronomy.ts#photoperiodResponseClassForStand` |
| live stand tick is `advanceCropStandTick` | source-verified | `crop-completion.ts` 1896, `crop-zones.ts` 821 |
| stage-gated daily quality | source-verified | `phenology.ts#dailyQualityProduct` |
| lagging stand / drought visible in field status | source-verified | `establishmentBlockFor`, `observability.ts` Ky block |
| flowering date observable | source-verified | `predictedFloweringDayFor`, `observability.ts` |

## Notes

No missing observation for oats found; the agent can see stand progress and the
boot–anthesis drought profile before deciding to irrigate or replant.
