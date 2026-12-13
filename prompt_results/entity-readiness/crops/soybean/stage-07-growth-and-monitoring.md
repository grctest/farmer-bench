# Stage 07 - Growth and monitoring (`soybean`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** stages planted -> emergence -> vegetative -> flowering -> pod fill -> mature; `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `photoperiodFactor` advance the 1,200-GDD stand; vernalization irrelevant; `dailyQualityProduct` stage-gated; `get_field_status` publishes population, stage, predicted flowering, water/N stress and next enabling tool; light pollination visible at flowering.

## Claimed behaviour

The stand should accrue thermal time day by day, integrate stress into a persistent quality product, and expose enough state for an agent to act before a window closes.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Stand creation | Pass | `src/farmbench/engine/phenology.ts#createCropStand` (gddTarget, base/upper temp, stage, predicted flowering, valuation terms required) |
| GDD and stages | Pass | `#gddForDay`, `#stageForGdd`, `#STAGE_GDD_FRACTIONS` (vegetative 0.15, flowering 0.5, grain_fill 0.7, mature 0.95); `#stageForStandGdd` is the current stage authority |
| Live advance | Pass | `#advanceCropStandTick` called from `src/farmbench/engine/crop-completion.ts` (line 1839) and `src/farmbench/engine/crop-zones.ts` (line 830) |
| Prompt-named advance | Fail (Low) | `#advanceStandDayWithClimate` has no caller outside `phenology.ts`; `#advanceStandDay` is also unwired. The live symbol is `advanceCropStandTick` |
| Effective GDD (vernalization x photoperiod x solar) | Pass | `#effectiveGddForDay`, `#photoperiodFactor`, `#solarGddModifier`; consumed by `src/farmbench/engine/agronomy.ts` (line 1169) and `crop-zones.ts` (line 792) |
| Vernalization irrelevant | Pass | `vernalizationIncluded` false for soybean; `vernalizationProgress` returns the neutral path |
| Stage-gated quality | Pass | `#dailyQualityProduct` + `#CROP_STRESS_WEIGHTS.soybean` [0.19,0.12,0.17,0.22,0.15,0.15]; geometric product persists across ticks |
| Pollination at flowering | Pass | `canonicalPollinationFactor` fed into the flowering tick quality sample |
| Observation | Pass | `get_field_status` via `src/farmbench/engine/observe.ts#buildObservation` publishes population, stage, predicted flowering, stress, harvest outlook; `get_field_harvest_outlook` for drydown |

## Trace

`src/farmbench/engine/agronomy.ts#createAgronomySystem` -> per-field pass -> `effectiveGddForDay` -> `advanceCropStandTick` -> `addQualitySample`/`dailyQualityProduct` -> persisted `cropStand` -> `buildObservation` -> `get_field_status`.

## Findings

- SBA-10 (Low): the prompt names `advanceStandDayWithClimate` as a live path, but it is unused outside its module. It is not a defect in the simulation (the live `advanceCropStandTick` does the work); it is documentation/naming drift that can mislead an auditor or a caller. Exact fix: either delete the dead exports or re-point the docs to `advanceCropStandTick`.

## Notes

Both whole-field and zoned stands now use `advanceCropStandTick`, so growth itself is not a zoned-path gap. No runtime probe.
