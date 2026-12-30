# Stage 6 — Yield effect and uniformity

## Result

**Functional for the live path; the legacy `yield.ts#waterStressFactor` is confirmed advisory with
no production caller.** The uniformity path is wired and visibly costs yield on a clogged pivot.

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Advisory legacy factor | `engine/yield.ts#waterStressFactor` | confirmed advisory | `yield.ts:184` exports `waterStress = waterStressFactor`; no production caller applies it as a multiplier (only the diagnostics/legacy readouts in `observe-alerts.ts` and `agronomy.ts` reference `advisoryLossFactorLabel`) |
| Live stress | `engine/soil.ts#waterStress` + `engine/agronomy.ts#etWaterQualityFactor` | pass | `waterChannel` feeds `advanceFieldCrop({ waterQuality })`, floored by `1 − waterStress(soil)` and the stage-Ky `etDeficitYieldFactor` |
| Yield QA | `engine/yield.ts#etDeficitYieldFactor` | pass | `1 − Ky·(1 − ETa/ETm)` stage-weighted; drives `rainfedFactor`/`irrigatedFactor` |
| Irrigation → soil → yield | `applyIrrigateCompletion` → `field.soil.waterMm` → `settleFieldWeatherAndSoil` → `updateSoilWithFlux` → `etWaterQualityFactor` | pass | irrigation raises soil water which raises ETa and therefore the yield channel |
| Uniformity factor | `engine/water-rights.ts#pivotUniformityFactor` | pass | `>= 85 → 1`; else `max(0.5, 0.55 + pct/200)`; `clogged = pct < 70` |
| Walk inspection | `#walkPivotInspection` | pass | `underWateredShare = round((85 − pct)/100 ×100)/100`; live via `inspect_pivot` (`tools/registry/field-work.ts`) |
| VRI | `engine/variable-irrigation.ts#setVariableIrrigation` / `#variableIrrigationFactor` / `#settleVariableIrrigation` | pass | per-zone factors 0.5..1.5, duplicate/unknown zone rejected; settlement written to `vriSettlement` and zone `soilWaterMm` |
| Sensor advice | `engine/sensor-irrigation.ts#sensorIrrigationAdvice` | pass | noisy reading `soil.waterMm + error`; never publishes hidden moisture; registered as `schedule_irrigation` (order 146.5) |
| Uniformity cost reaches yield | `applyIrrigateCompletion` | pass | `uniformityFactor` multiplies `effectiveMm`, so a clogged pivot delivers less soil water → lower ETa → lower `waterChannel` → lower `cumulativeQuality` at harvest |
| Notice | `applyIrrigateCompletion` → `PIVOT_UNIFORMITY` | pass | emitted when `underWateredShare > 0` |

## Trace

```
inspect_pivot(uniformity_pct=60)  → walkPivotInspection(60) = { clogged: true, underWateredShare: 0.25 }
irrigate_field(mm=20)
  → applyIrrigateCompletion: pivotUniformityFactor(60) = 0.85, deliveryFactor = stageWeight*0.85*setback
  → effectiveMm = 20 * deliveryFactor  → soil.waterMm += effectiveMm
  → PIVOT_UNIFORMITY notice
  → next agronomy tick: ETa lower → etWaterQualityFactor lower → cumulativeQuality lower
  → harvest yield reduced (biologicalYield = yieldPotentialPerAcre × cumulativeQuality)
```

## Findings referenced

None open (RS-02 is a Stage 2 issue; RS-08 is Stage 10).
