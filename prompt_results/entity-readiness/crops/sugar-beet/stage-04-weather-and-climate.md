# Stage 04 — Weather and climate: good and bad

**Verdict: Functional (source-side)** — thermal time, frost, crusting/replant, drought Ky, hail and humidity are all wired.

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | GDD basis 4.4/30 °C, 1,550 °C-days, `vernalization_included: false`; soil-temperature gate 4 °C published in `PLANTING_SLOPES.sugar_beet.minSoilTempC` and `CALIBRATED_PLANTING_WINDOWS.sugar_beet.minSoilTempC` | `catalog/data/crops/sugar_beet.json`, `engine/timing-curves.ts:110,378` | source-verified |
| Reachable | `get_weather_forecast` publishes p10/p50/p90 bands and `get_field_status` publishes `weatherOutlook`, `frostEscape`, `predictedFloweringDay`; weather is seed-derived, not caller-set | `tools/registry/observability.ts`, `engine/weather.ts#forecastWeatherWithConfidence`, `#publishedForecastBand` | source-verified |
| Executed | `gddForDay` (base 4.4, upper 30) accumulates only while the seedbed is trafficable and the thermal gate is open (`quarterlyCropGdd` in agronomy); `effectiveGddForDay`/`photoperiodFactor`/`solarGddModifier` apply; sugar beet is day-neutral (no vernalization, no photoperiod) | `engine/phenology.ts:512,1198,1237,1146`, `engine/agronomy.ts#quarterlyCropGdd` | source-verified |
| Effective | Post-plant crusting: `crustingEmergenceLossFraction` (25 mm / 48 h on loam/clay_loam → 20–35% loss) feeds `crustEmergenceFactor`, `emergedPlantsPerAcre`, `replantTriggered` (threshold 23,000, deadline day 125) | `engine/timing-curves.ts:440,484,559`, `engine/crop-zones.ts#cropWeatherStress:2010-2065` | source-verified |
| Effective | Water stress: `WATER_STRESS_KY.sugar_beet.overall = 1.0`; `etDeficitYieldFactor` applies `1 - Ky*(1-ETa/ETm)`; `waterStressKyDiagnostics` and `etWaterQualityFactor` surface the readout; `waterStressFactor` is advisory legacy (documented) | `engine/yield.ts:199,96`, `engine/agronomy.ts#waterStressKyDiagnostics`, `engine/observe-alerts.ts:1915` | source-verified |
| Effective | Frost, hail, drowning and heat kills resolve through the shared `evaluateCropKillGates`; sugar beet has a crop-scoped frost harvest gate with a forward forecast across the remaining horizon and a `FROST_RISK` override | `engine/crop-kill-gates.ts#evaluateCropKillGates`, `engine/weather.ts:68`, `tools/harvest-gates.ts#harvestFrostOutcome:151,199` | source-verified |
| Effective | Temperature units: engine GDD is Celsius; catalog validation rejects ambiguous Fahrenheit keys and documents ×1.8 (not ±32) | `catalog/crops.ts#assertCanonicalGddUnits` | source-verified |
| Observable | `get_field_status` publishes `waterStressKy`, `kyStageFallback`, `etDeficitFactor`, `etActualMm`/`etDeficitMm`, `frostEscape`, `predictedFloweringDay`, `replantRecommended`, `crustLossPct` | `engine/observe-views.ts:5924-6080`, `tools/registry/observability.ts:952-1010` | source-verified |

## Trace notes

- 1,550 °C-days is the second-highest GDD target after winter wheat (1,650). On the default weather path, a mid-window (Apr 10) planting reaches 1,550 GDD around run day 147 (late August) — well before the Sep 20 harvest window. This is the root of F-01.
- Late planting does **not** miss the 1,550 GDD target in the default regime: a May 30 planting still matures ~day 175 and accrues ~2,430 GDD by Nov 15. The late-planting cost comes from the calibrated yield slope and the insurance void factor (see stage 6), not from a missed maturity target (F-12 note).
- `predictedFloweringDayFor` is published for sugar beet as a generic GDD-fraction date. Sugar beet is a biennial that bolts only after vernalization; the "bolt-heat analogue" is not separately modelled. Advisory only.
- `soilTemperatureGate` / `calibratedPlantingSoilTempGate` are consumed by the zoned path (`crop-zones.ts:377-383`); whole-field planting uses `PLANTING_SLOPES.minSoilTempC` (4 °C) and `plantingSeedbedAssessment`. The gate value is consistent.

## Relevant findings

- F-01 (High): maturity-to-window gap drives the quality delay penalty (stage 8/9).
- F-12 (Low): late planting still reaches 1,550 GDD; the "too late = missed GDD" claim is not true in the default regime.
