# Stage 06 - Planting calendar: right, too early, too late

**Verdict: Fully functional.** The Mar 15 - Apr 15 window, Apr 1-15 optimum, 5 C soil gate, day-140 final-planting coverage, canola replant trigger, crust alert and the 0.65 stand are all live.

## Claim under test

Full window Mar 15 - Apr 15, optimum Apr 1-15, final planting day 140. `PLANTING_SLOPES` should give an early-spring optimum; `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`/`calibratedPlantingSoilTempGate` and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` must be live. Early cold soil means crusting, frost and replant; late planting compresses the 1,100 GDD season and delays the Jul 25 - Aug 15 harvest. A replant work order must rebind resources, insurance must use day 140, and the early window must be reachable under phase locks.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog window / optimum | Present | `canola.json` Mar 15 - Apr 15, optimal Apr 1-15; `catalog/crops.ts#cropCalendarWindow`; `get_crop_guide` publishes both | source-verified |
| Planting slope optimum | Live | `PLANTING_SLOPES.canola` optimal day 98 (Apr 8, inside the optimum window), early 0.003/day, late 0.006/day, 5 C gate; `plantingDateYieldFactor` consumed at planting | source-verified |
| Calibrated planting curve | N/A by design | `calibratedPlantingCropForCrop('canola')` returns null; canola uses the slope curve (documented fallback) | source-verified |
| Soil temperature gate | Live | `soilTemperatureGate('canola', soilTempC)` at 5 C | source-verified |
| Final planting day 140 + void factor | Live | `NON_RMA_FINAL_PLANTING_DAYS.canola = 140` and `RMA_CROP_PROFILES.canola.finalPlantingDay = 140`; `finalPlantingCoverage` + `FINAL_PLANTING_VOID_FACTOR = 0.7` | source-verified |
| Replant trigger | Live | `REPLANT_TRIGGERS.canola` {threshold 270,000, target 393,250, deadline 115}; `crop-zones.ts#cropWeatherStress` calls `replantTriggered`; canola crust alert uses `canolaCrustAlertDeadlineRunDay` | source-verified |
| Replant produces a new stand | Live | `crop-completion.ts:768-771` replant branch requires `replantRecommended` and rebinds a planting effect; `restoreTransplantBatchAfterAbandonedPlanting` handles cancel | source-verified |
| 0.65 stand flows to the ceiling | Live | `crop-completion.ts:1006` canola branch applies the fraction to `yieldPopulationFactor` | source-verified |
| Insurance prevented planting uses day 140 | Live | `calibrated-finance.ts#RMA_CROP_PROFILES.canola` (final 140, prevented-planting factor 0.55), `insurance-engine.ts#preventedPlantingCents` | source-verified |
| Early window reachable | Live by construction | Planting window opens Mar 15 (run day 15); phase tools are available in M/A/E with no window lock; only the 5 C soil gate and work windows can delay, which is intended | source-verified |

## Trace

- Tools: `plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion`; `get_replant_advice`; `enroll_insurance`/`claim_prevented_planting`.
- Planning views: `tools/work-order-planning.ts#plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`.
- Mutation: `yieldPotential` with planting fitness (date + insurance + herbicide + rotation), persisted on the stand.
- Observation: planting-window deadlines from `buildObservation`, field status `replantRecommended`/`emergedPlantsPerAcre`.

## Notes

- Canola's final planting day (140 = May 20) is more than a month after the catalog window end (Apr 15). Planting between Apr 16 and May 20 is inside the coverage deadline but outside the catalog window (non-blocking warning), which is the documented "free will with priced risk" design.
