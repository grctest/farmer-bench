# Stage 6 — Yield effect and uniformity

## Scope

Distinguish the advisory `yield.ts#waterStressFactor` from the live `soil.ts#waterStress` that reaches yield; verify `pivotUniformityFactor` (≥85% → 1, else `max(0.5, 0.55 + pct/200)`), `walkPivotInspection`, `setVariableIrrigation`/`variableIrrigationFactor`, and `sensorIrrigationAdvice` are wired where claimed, and that a clogged/out-of-uniformity pivot visibly costs yield on fields fed by the well.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Advisory helper (label only) | `src/farmbench/engine/timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS.waterStressFactor` = "advisory: legacy water-stress calculator, no settlement caller", surfaced by `observe-alerts.ts` `advisoryLossFactorLabel('waterStressFactor')`. Only non-test references of `yield.ts#waterStressFactor` are `public/engine.ts` re-exports and the authority map — **no production caller** | source-verified |
| Live soil stress | `src/farmbench/engine/soil.ts#waterStress(soil)` = `clamp(1 − (waterMm − wiltingPoint)/(fieldCapacity − wiltingPoint), 0, 1)`; called in `agronomy.ts` as `legacyWaterQuality: 1 − waterStress(soil)` into `etWaterQualityFactor` | source-verified |
| Yield channel | `etWaterQualityFactor` = `min(legacyWaterQuality, stage-weighted Ky ET-deficit factor)`; written to `cropStand.waterQuality` each tick; `phenology.ts` consumes `waterQuality` in the stand quality/yield-potenital accumulator → yield | source-verified |
| Uniformity factor | `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`: `undefined → 1`; `≥85 → 1`; otherwise `max(0.5, 0.55 + pct/200)`, rounded to 3dp; `clogged = pct < 70`; rejects out-of-range/non-finite | source-verified |
| Walk inspection | `#walkPivotInspection` returns `{clogged, underWateredShare, recommendation}`; consumed by `inspect_pivot` (`tools/registry/field-work.ts`, order 15.16, phase `*`) and by `applyIrrigateCompletion` for the `PIVOT_UNIFORMITY` notice | source-verified |
| Uniformity caller | settlement resolves uniformity from persisted `field.pivotUniformityPct` first (`resolveIrrigationAuthority`), then caller `uniformityPct`, then 1; `uniformityFactor` multiplies `effectiveMm` (so a clogged pivot genuinely reduces soil water and therefore yield via `waterStress`) | source-verified |
| VRI | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` (tool `set_variable_irrigation`, order 146, phase `M/A/E`) validates 1–6 zones, factor 0.5–1.5, known zone ids, unique zone ids; `#settleVariableIrrigation` computes per-zone effective mm; `#variableIrrigationFactor` is the acreage-weighted fallback; consumed in `applyIrrigateCompletion` | source-verified |
| Sensor advice | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` uses seeded noise (`BASE_MOISTURE_ERROR_MM = 12` scaled by `moistureNoiseMultiplier` from live sensors), returns `{advisedMm, uncappedDeficitMm, observedMoistureMm, noiseMultiplier, confidencePct}`; `schedule_irrigation` (order 146.5, `M/A/E`) calls it, then `createIrrigateWorkOrder` + `assertIrrigationOrderGates` | source-verified |
| Hidden moisture | advice reads `field.soil.waterMm + errorMm`; the exact value is not returned (rounded to 0.1) and no caller arg can reveal it | source-verified |
| Persistence | `vriSettlement` + `fields[].soil.waterMm` + `cropStand.waterQuality` are persisted; `assertWater` / state invariants re-validate soil and stand on the next tick | source-verified |

## Gate verdicts

- **Exposed** — pass. `inspect_pivot`, `set_variable_irrigation`, `schedule_irrigation` all registered once with complete schemas.
- **Reachable** — pass. No prerequisite; `set_variable_irrigation` needs a zoned field; `inspect_pivot` needs a field; `schedule_irrigation` needs a crop stand with a deficit.
- **Executed** — pass. `schedule_irrigation` returns `NO_IRRIGATION_NEEDED` when `advisedMm ≤ 0`, else creates and gates a real work order.
- **Effective** — pass. Failed uniformity reduces `effectiveMm` → lower soil water → higher `waterStress` → lower `waterQuality` in yield.
- **Observable** — pass. `PIVOT_UNIFORMITY` notice reports under-watered share and the call sequence; `get_field_status` shows `waterFilledPoreSpace`, `fieldWaterBudget`; `inspect_pivot` prints the recommendation.
- **Settled** — pass. No ledger is attached to uniformity; only water/soil truth changes, which is settled through the yield path, not a separate payment.

## Findings

- **DW-08 (Low)** — shared with Stage 5: the same `deliveryFactor` also scales soil depth, so a uniform pivot and a peak stage can over-credit mm.
