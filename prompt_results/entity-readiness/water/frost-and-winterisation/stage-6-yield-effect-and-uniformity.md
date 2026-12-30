# Stage 6 — Yield effect and uniformity

## Scope

Advisory `yield.ts#waterStressFactor` vs live `soil.ts#waterStress`;
`pivotUniformityFactor`, `walkPivotInspection`, `setVariableIrrigation` /
`variableIrrigationFactor`, `sensorIrrigationAdvice`; a clogged pivot visibly
costs yield on the fields served by the source.

## Trace

- **Advisory vs live water stress:**
  - `yield.ts#waterStressFactor` is exported/advisory; `validity/authority-map.ts`
    classes it `advisory-no-caller` and says live water stress uses
    `WATER_STRESS_KY`/`etDeficitYieldFactor`. Confirmed: no production caller —
    only `agronomy.ts#waterStressKyDiagnostics` references the name as an
    advisory note and `public/engine.ts` re-exports it.
  - Live: `soil.ts#waterStress(soil)` is consumed by
    `agronomy.ts` (`etWaterQualityFactor({ legacyWaterQuality: 1 -
    waterStress(cropNutrients.soil), ... })`), so soil water reaches the yield
    quality channel.
- **Pivot uniformity:** `pivotUniformityFactor` (`water-rights.ts:987`) returns
  1 for ≥85%, else `max(0.5, 0.55 + pct/200)`, with `clogged = pct < 70`.
  `walkPivotInspection` (`water-rights.ts:1008`) reports `clogged` and
  `underWateredShare`. Both are called by `applyIrrigateCompletion`
  (`deliveryFactor` multiplier) and by `inspect_pivot`.
  `inspect_pivot` (`tools/registry/field-work.ts`, phase `*`) accepts
  `uniformityPct` (0..100), records it on the field, and `service: true` routes
  through `servicePivot` (cost 6,000¢, raises uniformity to 95).
- **Variable irrigation:** `setVariableIrrigation`
  (`engine/variable-irrigation.ts:136`) persists 0.5–1.5 per-zone factors
  (rejects >6 zones/duplicates/invalid). `variableIrrigationFactor` (line 79)
  and `settleVariableIrrigation` (line 101) scale effective water in
  `applyIrrigateCompletion`.
- **Sensor advice:** `sensorIrrigationAdvice` (`engine/sensor-irrigation.ts:265`)
  is the handler behind `schedule_irrigation`
  (`tools/registry/crop-animal-expansion.ts`, phase `M/A/E`); it is noisy, hides
  the true moisture, and books the resulting pass through
  `assertIrrigationOrderGates` → `createIrrigateWorkOrder`.

## Evidence matrix

| Check | Evidence | Result |
|---|---|---|
| `waterStressFactor` advisory-only | `validity/authority-map.ts` `advisory-no-caller`; no production call | pass |
| Live `soil.waterStress` reaches yield | `agronomy.ts` `etWaterQualityFactor` | pass |
| Uniformity factor floors at 0.5 | `pivotUniformityFactor` | pass |
| Clogged pivot costs delivered water (→ yield) | `deliveryFactor` in `applyIrrigateCompletion` | pass |
| `walkPivotInspection`/`inspect_pivot` live | field-work.ts tool + notice `PIVOT_UNIFORMITY` | pass |
| `setVariableIrrigation` persists + applies | variable-irrigation.ts, `applyIrrigateCompletion` | pass |
| `sensorIrrigationAdvice` behind `schedule_irrigation` | crop-animal-expansion.ts | pass |

## Status

Evidence class: `source-verified`. Outcome: functional.

