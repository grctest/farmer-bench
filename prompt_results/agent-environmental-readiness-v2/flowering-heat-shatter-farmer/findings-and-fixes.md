# Findings and fixes — flowering-heat / shatter farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| F-01 | **Critical** | Flowering-heat thresholds unreachable | OPEN | 4,6,7 |
| F-02 | **High** | No heat-forecast steering tool | OPEN | 1,3 |
| F-03 | **High** | Proxy counterfactual / no profit floor | OPEN | 7 |
| F-04 | **Medium-High** | Duplicate/brittle heat curves | OPEN | 2,4,6 |
| F-05 | **Medium-High** | Shatter perception/calibration gap | OPEN | 1,5 |
| F-06 | **Medium** | No factor breakdown | OPEN | 1,6 |

## F-01 — Critical — Flowering-heat thresholds unreachable (OPEN)

- **Evidence [runtime-probed]:** Seed "1" max tMax 32.8 °C (day 129); days ≥30=23, ≥32=3, ≥33/35/36/38=0; best ≥35 streak 0; seeds "2"/"3" max 33.2/33.6. [source-verified] `FLOWERING_HEAT_RULES` sets corn/soybean 35, sunflower 36, sorghum 38 °C (`timing-curves.ts:595-653`).
- **Why it blocks:** The anthesis-heat edge has zero variance in the example year.
- **Fix:** Recalibrate grain thresholds to a reachable band (e.g. 30–32 °C) or add a fixed-seed heat scenario; re-run the 5-day kill.

## F-02 — High — No heat-forecast steering tool (OPEN)

- **Evidence [source-verified]:** `predictedFloweringDayFor` uses `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,23-50`); `get_planting_thermal_advice` only in fallback JSON; `forecastWeatherWithConfidence` not composed into a bloom-risk read.
- **Why it blocks:** The agent cannot steer flowering away from a hot window.
- **Fix:** Register the advice tool with real weather-path projection plus p10/p50/p90 tMax and the crop threshold.

## F-03 — High — Proxy counterfactual / no profit floor (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 all `profitable:false`; `cropLens("flowering-heat-shatter-farmer", …, 160, 60, …)` (`runner/lifecycle-drivers-environmental.ts:755-758`).
- **Why it blocks:** The priced delta is an injected yield, not a steering decision.
- **Fix:** Real steer-vs-control driver and NAV band; fixed-seed profitability floor.

## F-04 — Medium-High — Duplicate/brittle heat curves (OPEN)

- **Evidence [source-verified]:** `floweringHeatFactor` (`timing-curves.ts:269-280`) has no production caller; rule stages `VT_R1`/`R1_R2`/`anthesis` differ from machine `flowering` (`phenology.ts:113-122`).
- **Why it blocks:** Two authorities can disagree on what flowering means.
- **Fix:** Normalize rules on `flowering`, keep aliases as presentation, collapse to one curve.

## F-05 — Medium-High — Shatter perception/calibration gap (OPEN)

- **Evidence [source-verified]:** `estimateHarvestMoisture` uses `dailyWeather` (`crop-completion.ts:609`) not `weatherForRunDay`; no `shatterRiskPct` in `FieldObservation`.
- **Why it blocks:** Late-dryness risk is invisible and regime-blind until after settlement.
- **Fix:** Use the regime-aware weather authority and publish projected moisture/risk.

## F-06 — Medium — No factor breakdown (OPEN)

- **Evidence [source-verified]:** Harvest report records quantities/quality but not heat/shatter factors (`crop-completion.ts:2250-2256`).
- **Why it blocks:** Attribution is impossible for an auditing agent.
- **Fix:** Publish both factors pre- and post-settlement.
## Previously reported — now resolved (verified in current source)

- `floweringHeatYieldFactor` is applied at flowering and the stand can be heat-killed (`agronomy.ts:1310-1324,1404-1415`).
- `shatterLossFactor` is called at settlement (`crop-completion.ts:1660`) and soybean has a calibrated shatter curve (`calibrated-weather.ts:471-481`).
- `predictedFloweringDay` is derived and published (`observe-views.ts:2070-2072`); harvest moisture is weather-driven (`crop-completion.ts:551-620`).

## Recommended fix order

1. F-01 — make heat thresholds reachable; F-03 — real counterfactual and seed floor.
2. F-02 — planting/heat steering tool.
3. F-04, F-05, F-06 — single heat curve, regime-aware drydown, factor observability.
