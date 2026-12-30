# Stage 6 — Yield effect and uniformity

**Prompt scope.** Distinguish the advisory `yield.ts#waterStressFactor` (no production caller) from the
live `soil.ts#waterStress` that reaches yield. Verify `pivotUniformityFactor` (≥85% → 1, else
`max(0.5, 0.55+pct/200)`), `walkPivotInspection`, `setVariableIrrigation`/`variableIrrigationFactor` and
`sensorIrrigationAdvice` are wired where claimed, and that a clogged or out-of-uniformity pivot visibly
costs yield.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Advisory helper | `yield.ts#waterStressFactor` — exported, **no production caller**; `agronomy.ts` doc block says do not apply as a second multiplier | `engine/yield.ts` | source-verified |
| Live water channel | `agronomy.ts` computes `legacyWaterQuality = 1 − soil.ts#waterStress(soil)` and `etWaterQualityFactor(...)` (min of legacy and `etDeficitYieldFactor` over `WATER_STRESS_KY`) → `waterQuality` → `cumulativeQuality` → yield | `engine/agronomy.ts`, `engine/soil.ts#waterStress`, `engine/yield.ts#etDeficitYieldFactor` | source-verified |
| `cropCoefficient` | stage-banded `cropCoefficient(cropId, stage)` supplies `cropKc` to `etPotentialMm` | `engine/weather.ts#cropCoefficient` | source-verified |
| Uniformity | returns `{factor: 1, clogged:false}` at ≥85%; else `max(0.5, 0.55 + pct/200)`, `clogged = pct < 70` | `engine/water-rights.ts#pivotUniformityFactor` | source-verified |
| Inspection | `walkPivotInspection` returns `underWateredShare` and a clean/service recommendation | `engine/water-rights.ts#walkPivotInspection` | source-verified |
| Tools | `inspect_pivot` (with optional `uniformity_pct` metering and paid `service` via `servicePivot`, +8 points, 6,000¢) | `tools/registry/field-work.ts`, `water-operations.ts#servicePivot` | source-verified |
| VRI | `set_variable_irrigation` stores 0.5–1.5 factors for ≤6 known zones; `settleVariableIrrigation` applies per-zone; `variableIrrigationFactor` is the acreage-weighted scalar for non-zoned fields | `engine/variable-irrigation.ts`, `tools/registry/crop-animal-expansion.ts` | source-verified |
| Sensor advice | `sensorIrrigationAdvice` adds seeded noise scaled by `moistureNoiseMultiplier` (sensor drift, accuracy, outage, expiry); caps advice at 50 mm; `schedule_irrigation` turns it into an ordinary order | `engine/sensor-irrigation.ts`, `crop-animal-expansion.ts` | source-verified |
| Settlement effect | `applyIrrigateCompletion` multiplies delivery by `uniformityFactor`, writes `PIVOT_UNIFORMITY` notice with the missed share, and recomputes `soil.waterMm` | `engine/water-rights.ts#applyIrrigateCompletion` | source-verified |
| Observation | `fieldWaterService.pivotUniformityPct/pivotUniformityFactor/pivotClogged` | `observe-alerts.ts` | source-verified |

## Yield path check

`uniformityFactor < 1` (or a lower `stageWeight`) reduces `effectiveMm` → the soil profile is lower →
`waterStress(soil)` is higher → `legacyWaterQuality` is lower → `waterQuality` is lower →
`cumulativeQuality` is lower → harvested yield is lower. Uniformity is therefore consequential, but
**indirectly** via the soil-water pool; there is no separate per-zone yield penalty. The
`PIVOT_UNIFORMITY` notice is the only direct disclosure.

`sensorIrrigationAdvice` never reveals true moisture: the returned `observedMoistureMm` is the seeded
noise-added reading and `confidencePct = (1 − noise) × 100`.

## Result

**Pass.** The advisory-vs-live distinction is confirmed from source; uniformity, inspection, VRI and
sensor advice are all wired to state and settlement. The yield effect is indirect-but-live. No runtime
probe executed.
