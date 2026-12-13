# Stage 06 - Planting calendar: right, too early, too late

**Verdict: Partially functional.** The May 15 - Jun 20 window, May 25 - Jun 5 optimum, 10 C gate, day-170 void factor and priced slopes are live. One Medium finding: the 0.875 stand fraction is not priced into yield (DRY-05).

## Claim under test

Window May 15 - Jun 20, optimum May 25 - Jun 5, RMA final day 170. `PLANTING_SLOPES` should give a late-May/early-June optimum with a steeper late slope. `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`/`calibratedPlantingSoilTempGate`, `finalPlantingCoverage` and `FINAL_PLANTING_VOID_FACTOR = 0.7` must be live. Replant must rebind resources; insurance must use the same calendar.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog window / optimum | Present | `dry_bean.json` May 15 - Jun 20, optimal May 25 - Jun 5; `cropCalendarWindow`; `get_crop_guide` | source-verified |
| Planting slope optimum | Live | `PLANTING_SLOPES.dry_bean` optimal day 150 (May 30, inside the optimum), early 0.003, late 0.007, gate 10 C | source-verified |
| Calibrated curve | N/A by design | `calibratedPlantingCropForCrop('dry_bean')` returns null; slope curve used | source-verified |
| Soil-temperature gate | Live | `soilTemperatureGate('dry_bean', ...)` at 10 C | source-verified |
| Final day 170 + void factor | Live | `NON_RMA_FINAL_PLANTING_DAYS.dry_bean = 170`; `finalPlantingCoverage`; `FINAL_PLANTING_VOID_FACTOR = 0.7` | source-verified |
| Replant work order | Limited | `REPLANT_TRIGGERS` has no dry_bean, so the replant effect (which requires `replantRecommended`) cannot fire; the agent can still plant a fresh order on a failed stand | source-verified |
| 0.875 stand priced | **No** | `crop-completion.ts:1006` applies the fraction only to canola (DRY-05) | source-verified |
| Insurance calendar | **Unavailable** | `enroll_insurance` rejects dry_bean (`UNSUPPORTED_CROP`) because `RMA_CROP_PROFILES` has no dry_bean row; the day-170 deadline is not reachable through insurance | source-verified |

## Finding

**DRY-05 (Medium) - 0.875 final-stand fraction not applied.** `dry_bean.json` publishes 0.875; only canola receives it at harvest. Dry-bean yield is priced on 100% of planted seed, ~14% above its own stand assumption.

## Trace

- Tools: `plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion`; `get_replant_advice`; `enroll_insurance`.
- Planning: `work-order-planning.ts#plantingWindowsForCrop`, `plantingWindowDeadlines`.
- Persisted: stand with planting fitness.
