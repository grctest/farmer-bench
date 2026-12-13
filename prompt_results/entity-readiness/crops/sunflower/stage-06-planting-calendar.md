# Stage 06 - Planting calendar: right, too early, too late

**Verdict: Partially functional.** The May 1 - Jun 15 window, May 10-30 optimum, 8 C soil gate, day-165 final-planting coverage and the late-planting slope are live. Two Medium gaps: no sunflower replant trigger (SUF-05) and the published 0.9 final-stand fraction is not priced into sunflower yield (SUF-06).

## Claim under test

Full window May 1 - Jun 15, optimum May 10-30, final planting day 165. `PLANTING_SLOPES` should give a late-spring optimum and `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate` and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` must all be live. Too early means crusting, stand kill and replant cost; too late compresses the 1,200 GDD season, pushes flowering into heat, delays harvest into the frost window and can void coverage. A replant work order must rebind seed, labour and machine; a Jun 15 planting must be able to mature before frost.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog window / optimum | Present | `sunflower.json` planting window May 1-Jun 15, optimal May 10-30; `catalog/crops.ts#cropCalendarWindow` converts to run days; `get_crop_guide` publishes both | source-verified |
| Planting slope optimum | Live | `timing-curves.ts#PLANTING_SLOPES.sunflower` = optimal day 140 (May 20, inside the optimum window), early 0.002/day, late 0.005/day, 8 C gate; `#plantingDateYieldFactor` consumed by planting settlement | source-verified |
| Calibrated planting curve | N/A by design | `#calibratedPlantingCropForCrop('sunflower')` returns null; sunflower uses the slope curve. This is documented fallback, not a missing wire | source-verified |
| Soil temperature gate | Live | `#soilTemperatureGate('sunflower', soilTempC)` at 8 C | source-verified |
| Final planting day 165 and void factor | Live | `NON_RMA_FINAL_PLANTING_DAYS.sunflower = 165` and `RMA_CROP_PROFILES.sunflower.finalPlantingDay = 165` (Jan-based DOY); `#finalPlantingCoverage` + `#FINAL_PLANTING_VOID_FACTOR = 0.7`; post-deadline planting is `void_uninsured` with the fitness penalty unless overridden | source-verified |
| Prevented planting uses day 165 | Live | `calibrated-finance.ts#RMA_CROP_PROFILES.sunflower` (final 165, prevented-planting factor 0.55), `insurance-engine.ts#preventedPlantingCents` | source-verified |
| 0.9 final stand priced | **Not for sunflower** | `crop-completion.ts:1006` applies `typical_final_stand_fraction` only when `crop.id === 'canola'`; sunflower keeps 1.0 (SUF-06) | source-verified |
| Replant work order | **Cannot fire for sunflower** | `timing-curves.ts#REPLANT_TRIGGERS` has no `sunflower` key; `replantTriggered` needs the key; `crop-completion.ts:768-771` requires `cropStand.replantRecommended === true` for a replant effect (SUF-05) | source-verified |
| Jun 15 planting can mature before frost | Feasible by source arithmetic | Jun 15 is run day 107; the default frost day is 290 (Oct 17) = 124 days. 1,200 GDD needs a mean of 9.7 GDD/day over that span, below central-Iowa summer means at base 6.7 C. Not runtime-probed | source-verified arithmetic |

## Findings

**SUF-05 (Medium) - no `REPLANT_TRIGGERS.sunflower`.** `REPLANT_TRIGGERS` (`timing-curves.ts:522-580`) lists corn, soybean, oats, barley, pumpkin, canola, potato and sugar beet only. `hasReplantTriggerForCrop('sunflower')` is false, so a crust-killed sunflower stand never sets `replantRecommended`, and the replant branch that rebinds seed/labour/machine (`crop-completion.ts:768`) is unreachable. The agent can still plant a fresh order on a failed stand, but the specific replant economics and rescue advice (`remainingSeasonGddForDay`) never engage.

**SUF-06 (Medium) - 0.9 final-stand fraction not applied.** `sunflower.json` publishes `typical_final_stand_fraction: 0.9`; `crop-completion.ts:1006-1010` applies it only for canola. Sunflower yield is therefore priced on 100% of planted seeds, about 11% above its own catalog stand assumption.

## Trace

- Tool: `plant_field` -> `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (validates variety, population band, frost gate, carryover wait) -> work order -> `crop-completion.ts#applyPlantCompletion`.
- Mutation: `yieldPotential` with `catalogMaxYield`, soil class, planting fitness (date + insurance + herbicide + rotation), seed quality, population; persisted on `field.cropStand`.
- Calendar gate: `tools/work-order-planning.ts#plantingWindowsForCrop`/`plantingWindowDeadlines` publish the window and final day; `outsideCatalogWindowWarning` is non-blocking.
- Replant advice: `tools/registry/observability.ts#getReplantAdvice`; `crop-zones.ts#cropWeatherStress` calls `replantTriggered` only for crops with a trigger.
- Insurance: `enroll_insurance` derives the day-165 deadline from the RMA profile; `claim_prevented_planting` requires a real policy, event and acreage report.
