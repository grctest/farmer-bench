# Stage 07 - Growth and monitoring (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** stages planted -> emergence -> vegetative/tillering -> dormant/vernalizing -> stem elongation -> boot -> anthesis -> grain fill -> mature with Feekes markers; `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `vernalizationProgress`, `photoperiodFactor` advance across the year boundary; `dailyQualityProduct` stage-gated; field status publishes population, stage, vernalization, predicted flowering, stress, next tool; an un-met vernalization must be observable.

## Claimed behaviour

The stand should survive the Day-365 boundary, keep accruing vernalized thermal time in year 1, and expose enough state to diagnose a stalled stand.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Stand persists across year boundary | Pass | `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` (lines 1814-1838) expires only perennial stands at day 365; annual winter wheat keeps its stand |
| GDD and stage ladder | Pass | `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`, `#STAGE_GDD_FRACTIONS`, `#stageForStandGdd` |
| Vernalization gate | Pass | `#stageForStandGdd` holds at `vegetative` until 600 chill hours (WW-03 resolved per prompt; confirmed in source) |
| Chilling accrual across years | Pass | `src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting` counts whole years when `currentYearIndex > plantingYearIndex` |
| Effective GDD / photoperiod | Pass | `#effectiveGddForDay`, `#photoperiodFactor`; `agronomy.ts` line 1169, `crop-zones.ts` line 792 |
| Vernalization observable | Pass | `src/farmbench/engine/observe-views.ts` lines 622, 2761 publish `vernalizationProgress` against the required hours |
| Predicted flowering | Pass | `#predictedFloweringDayFor` persisted on the stand and published |
| Live advance | Pass | `#advanceCropStandTick` via `advanceFieldCrop` and `crop-zones.ts#advanceZoneTick` |
| Prompt-named advance | Fail (Low) | `#advanceStandDayWithClimate` has no caller outside `phenology.ts` |
| Feekes markers | Fail (Low/Medium) | no Feekes-scale field was found in the stand/observation types; stage names are the machine ladder |
| Reach harvest within horizon | Fail | Harvest is year 1 (WW-01) |

## Trace

`createAgronomySystem` -> `settleFieldWeatherAndSoil` -> `effectiveGddForDay` -> `advanceCropStandTick` -> `stageForStandGdd` -> `dailyQualityProduct` -> persisted stand -> `buildObservation` -> `get_field_status`.

## Findings

- WW-01 (Critical) is visible here: by day 365 the stand is still growing toward a harvest that the run cannot reach.
- WW-11 (Low): `advanceStandDayWithClimate` is dead; the live symbol is `advanceCropStandTick`.
- WW-13 (Low): the prompt describes Feekes-scale markers (10.5.1) but the persisted stand/observation carries no Feekes field; the Fusarium timing is derived from `predictedFloweringDay`.

## Notes

The year-boundary persistence is source-verified; no runtime probe.
