# Stage 07 - Growth and monitoring (`oats`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** planted -> emergence -> vegetative/tillering -> boot -> anthesis -> grain fill -> mature; `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `photoperiodFactor` advance the 1,100-GDD stand at a 4.4 C base; `vernalizationProgress` irrelevant; `dailyQualityProduct` stage-gated; field status publishes population, stage, predicted flowering, water/N stress, next enabling tool.

## Claimed behaviour

The oats stand should accrue thermal time, integrate stress, and expose actionable state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Stand creation | Pass | `src/farmbench/engine/phenology.ts#createCropStand` |
| GDD and stages | Pass | `#gddForDay`, `#stageForGdd`, `#STAGE_GDD_FRACTIONS`, `#stageForStandGdd` |
| Live advance | Pass | `#advanceCropStandTick` from `src/farmbench/engine/crop-completion.ts` (line 1839) and `src/farmbench/engine/crop-zones.ts` (line 830) |
| Prompt-named advance | Fail (Low) | `#advanceStandDayWithClimate` has no caller outside `phenology.ts` |
| Effective GDD / photoperiod | Pass | `#effectiveGddForDay`, `#photoperiodFactor`; `agronomy.ts` line 1169, `crop-zones.ts` line 792 |
| Vernalization irrelevant | Pass | oats `vernalizationIncluded` false |
| Stage-gated quality | Pass | `#dailyQualityProduct`, `#CROP_STRESS_WEIGHTS.oats` [0.18,0.15,0.19,0.16,0.16,0.16] |
| Observation | Pass | `get_field_status`, `get_field_harvest_outlook`; `harvestExplainView` |

## Trace

`createAgronomySystem` -> per-field pass -> `effectiveGddForDay` -> `advanceCropStandTick` -> `addQualitySample`/`dailyQualityProduct` -> persisted stand -> `buildObservation` -> `get_field_status`.

## Findings

- OA-09 (Low): `advanceStandDayWithClimate` is dead; the live symbol is `advanceCropStandTick`.

## Notes

Both whole-field and zoned stands use the same advance authority. No runtime probe.
