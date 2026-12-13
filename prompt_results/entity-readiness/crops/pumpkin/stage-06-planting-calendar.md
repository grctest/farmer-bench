# Stage 06 - Planting calendar: right, too early, too late

**Verdict: Partially functional.** The May 10 - Jun 10 window, May 15-30 optimum, replant trigger and day-160 void factor are live, but the 0.85 stand is not priced (PUM-05), no RMA profile exists so insurance/prevented planting is unavailable (PUM-06), and the live soil gate is 12 C rather than the documented 10 C (PUM-10).

## Claim under test

Window May 10 - Jun 10, optimum May 15-30, RMA final planting day 160. `PLANTING_SLOPES` should give a mid-May optimum with a steeper late slope. `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`/`calibratedPlantingSoilTempGate`, `finalPlantingCoverage` and `FINAL_PLANTING_VOID_FACTOR = 0.7` must be live. Replant must rebind resources, insurance must use the same calendar, and the early window must be reachable under phase locks.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog window / optimum | Present | `pumpkin.json` May 10 - Jun 10, optimal May 15-30; `cropCalendarWindow`; `get_crop_guide` | source-verified |
| Planting slope optimum | Live | `PLANTING_SLOPES.pumpkin` optimal day 142 (May 22, inside the optimum window), early 0.003, late 0.006, gate 12 C | source-verified |
| Calibrated curve | N/A by design | `calibratedPlantingCropForCrop('pumpkin')` returns null; slope curve used | source-verified |
| Soil-temperature gate | Live at 12 C | `soilTemperatureGate('pumpkin', ...)`; the prompt says 10 C and the catalog GDD base is 10 C (PUM-10) | source-verified |
| Final planting 160 + void factor | Live | `NON_RMA_FINAL_PLANTING_DAYS.pumpkin = 160`; `finalPlantingCoverage`; `FINAL_PLANTING_VOID_FACTOR = 0.7` | source-verified |
| Replant trigger | Live | `REPLANT_TRIGGERS.pumpkin` {2,678 threshold, 4,463 target, day 155}; called by `cropWeatherStress`; `replantEconomics` priced | source-verified |
| Replant rebinds resources | Live | `crop-completion.ts:768-771` replant effect; seed/labour/machine binding through the planting order | source-verified |
| 0.85 final stand | **Not priced** | `crop-completion.ts:1006` canola-only (PUM-05) | source-verified |
| Insurance prevented planting | **Unavailable** | `RMA_CROP_PROFILES` has no `pumpkin`; `enroll_insurance` returns `UNSUPPORTED_CROP` (PUM-06) | source-verified |
| Early window reachable | Live by construction | Window opens May 10 (run day 71); M/A/E tools available; only the soil gate and work windows delay | source-verified |

## Findings

**PUM-05 (Medium) - 0.85 final-stand fraction not applied.** `pumpkin.json` publishes 0.85; only canola receives it at harvest. Pumpkin yield is priced on 100% of planted seed, ~18% above its own stand assumption.

**PUM-06 (Medium) - no RMA profile, so insurance/prevented planting is unavailable.** `enroll_insurance` rejects `pumpkin` with `UNSUPPORTED_CROP` and lists the four allowed crops. The day-160 deadline is published only for the planting void factor; there is no policy, no prevented-planting claim and no indemnity for the crop.

**PUM-10 (Low) - planting soil gate is 12 C, not 10 C.** `PLANTING_SLOPES.pumpkin.minSoilTempC = 12` while the catalog GDD base and the prompt's documented gate are 10 C. The warmer cucurbit gate is agronomically defensible, but the two published numbers disagree and no calibrated window pins one.

## Trace

- Tools: `plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion`; `get_replant_advice`; `enroll_insurance`/`claim_prevented_planting`.
- Planning views: `work-order-planning.ts#plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`.
- Persisted: stand on the field with planting fitness.

## Notes

- The final planting day 160 is Jun 9 (Jan basis: May 31 = 151, so 160 = Jun 9), essentially the catalog window end Jun 10. A later planting is committed but voided.
