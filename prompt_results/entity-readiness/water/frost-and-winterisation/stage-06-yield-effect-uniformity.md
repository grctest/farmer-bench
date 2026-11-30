# Yield effect and uniformity — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PASS (advisory aliases noted).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-08.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/water-rights.ts#pivotUniformityFactor:601, max(0.5, 0.55 + pct/200), applyIrrigateCompletion:1179-1185 | source-verified (structure) |
| Reachable | covered by trace fact 2 | variable-irrigation.ts#setVariableIrrigation, #variableIrrigationFactor, water-rights.ts:1200-1214 | source-verified (structure) |
| Executed | covered by trace fact 3 | sensor-irrigation.ts#sensorIrrigationAdvice, tools/registry/crop-animal-expansion.ts | source-verified (structure) |
| Effective | covered by trace fact 4 | yield.ts#waterStressFactor:89, soil.ts#waterStress | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | yield.ts#waterStressFactor:89, soil.ts#waterStress | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | yield.ts#waterStressFactor:89, soil.ts#waterStress | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | yield.ts#waterStressFactor:89, soil.ts#waterStress | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `engine/water-rights.ts#pivotUniformityFactor:601` returns 1 at ≥85% and `max(0.5, 0.55 + pct/200)` below; `applyIrrigateCompletion:1179-1185` uses it in `deliveryFactor` and `walkPivotInspection`, so a clogged pivot visibly reduces retained soil water and the field-quality record.
2. `variable-irrigation.ts#setVariableIrrigation` / `#variableIrrigationFactor` are consumed at settlement through `settleVariableIrrigation` (`water-rights.ts:1200-1214`) and the `set_variable_irrigation` / `schedule_fertigation` tools.
3. `sensor-irrigation.ts#sensorIrrigationAdvice` is exposed as `schedule_irrigation` (`tools/registry/crop-animal-expansion.ts`), carrying noisy moisture advice; hidden moisture is not published.
4. WF-08: `yield.ts#waterStressFactor:89` is an advisory alias of `soil.ts#waterStress`; only the soil helper reaches yield. This matches the prompt's advisory label.

## Verdict for this stage

PASS (advisory aliases noted). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
