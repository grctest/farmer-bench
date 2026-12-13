# Stage 07 - Growth and monitoring (`sorghum`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** planted -> emergence -> vegetative -> boot -> flowering -> grain fill -> mature; `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `photoperiodFactor` advance the 1,300-GDD stand at a 38 C ceiling; `vernalizationProgress` irrelevant; `dailyQualityProduct` stage-gated; `get_field_status` publishes population, stage, predicted flowering, water/N stress, next enabling tool.

## Claimed behaviour

The sorghum stand should accrue thermal time, integrate stress, and expose actionable state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Stand creation | Pass | `src/farmbench/engine/phenology.ts#createCropStand` |
| GDD / stages | Pass | `#gddForDay`, `#stageForGdd`, `#STAGE_GDD_FRACTIONS`, `#stageForStandGdd` |
| Live advance | Pass | `#advanceCropStandTick` from `src/farmbench/engine/crop-completion.ts` (line 1839) and `src/farmbench/engine/crop-zones.ts` (line 830) |
| Prompt-named advance | Fail (Low) | `#advanceStandDayWithClimate` has no caller outside `phenology.ts` |
| Effective GDD / photoperiod | Pass | `#effectiveGddForDay`, `#photoperiodFactor`; `agronomy.ts` line 1169, `crop-zones.ts` line 792 |
| Vernalization irrelevant | Pass | `sorghum.json` `vernalization_included: false` |
| Stage-gated quality | Pass | `#dailyQualityProduct`, `#CROP_STRESS_WEIGHTS.sorghum` [0.21,0.16,0.19,0.15,0.15,0.14] |
| Observation | Pass | `get_field_status`, `get_field_harvest_outlook`; `harvestExplainView` |

## Trace

`createAgronomySystem` -> per-field pass -> `effectiveGddForDay` -> `advanceCropStandTick` -> `addQualitySample`/`dailyQualityProduct` -> persisted stand -> `buildObservation` -> `get_field_status`.

## Findings

- SG-10 (Low): `advanceStandDayWithClimate` is dead; the live symbol is `advanceCropStandTick`.

## Notes

Both whole-field and zoned stands use the same advance authority. No runtime probe.
