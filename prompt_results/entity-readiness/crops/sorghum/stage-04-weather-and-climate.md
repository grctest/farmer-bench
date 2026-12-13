# Stage 04 - Weather and climate: good and bad (`sorghum`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** GDD 10/38 C, 1,300 C-days; 38 C ceiling highest in catalog; Celsius, Fahrenheit x1.8; `predictedFloweringDayFor`; drought hedge rests on `waterStressFactor` being flatter than corn; `floweringHeatYieldFactor` respects 38 C; crusting, waterlogging, hail, frost, disease; extreme heat above 38 C eventually hurts; a source proof that the fallback is identical to or harsher than corn's is a material finding.

## Claimed behaviour

Sorghum should keep accumulating heat up to 38 C, suffer less from drought than corn, and still be killable by frost, hail and extreme heat.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Celsius GDD + 38 C upper | Pass | `src/farmbench/engine/phenology.ts#gddForDay` uses the stand upper temp; `sorghum.json` upper 38 |
| Fahrenheit x1.8 | Pass | `src/farmbench/core/units.ts` |
| Flowering projection | Pass | `#predictedFloweringDayFor` persisted and published |
| Explicit drought Ky | **Pass (prompt premise corrected)** | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.sorghum` = `{ overall: 0.65 }`; `#waterStressCropIdFor('sorghum')` -> `'sorghum'`; `#waterStressStageFor` returns `overall` for every stage |
| Flatter than corn | Pass | 0.65 overall vs corn 1.3 overall / 1.5 at VT_R1; lower Ky means less yield loss per unit ET deficit (`#etDeficitYieldFactor`) |
| Consumed biologically | Pass | `etDeficitYieldFactor` in the agronomy water-stress path; `waterStressKyDiagnostics` publishes it |
| Flowering heat ceiling | Pass | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.sorghum` threshold 38 C, 2-4%/day, stage `flowering`; `floweringHeatGroup('sorghum')`; `crop-kill-gates.ts#evaluateCropKillGates` |
| Extreme heat still hurts | Pass | Above 38 C the GDD upper cut stops accumulation and the heat rule starts losing yield; drought/flood/heat kill gates remain |
| Crusting / replant | Pass | `#crustingEmergenceLossFraction`, `#replantTriggered` |
| Hail / frost / disease | Pass | `hailDamageFactor`, frost kill gate, `diseaseSeverityYieldFactor` |
| Waterlogging | Pass | `src/farmbench/engine/yield.ts#waterloggingStressFactor` |

## Trace

`src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `settleFieldWeatherAndSoil` -> `weatherForField`/`dailyWeather` -> `gddForDay` -> `effectiveGddForDay` -> `advanceCropStandTick` -> kill gates (`evaluateCropKillGates`) -> `dailyQualityProduct` -> persisted stand -> harvest -> lot.

## Findings

No defect. The prompt's central suspicion - that the missing Ky entry routes sorghum through a harsh generic fallback - does not hold in current source: an explicit, deliberately shallow `sorghum` Ky exists and `waterStressCropIdFor` maps it directly.

## Notes

`WATER_STRESS_KY.sorghum` has only an `overall` key, so every stage uses 0.65; that is the documented single shallow band, not an accidental fallback. No runtime probe.
