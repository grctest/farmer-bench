# Findings and fixes — flowering-heat / shatter farmer

Source-first v2 re-audit. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes I actually executed with Node 26 type-stripping (no `bun`). No live provider; no source/`lat.md/`/golden/reference changes.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| F-01 | **Critical** | Main grain flowering-heat thresholds (35/36/38 °C) never occur on seeds 1–3 (max 32.8/33.2/33.6), and the five-hot-day kill streak is 0. | 4, 6, 7 |
| F-02 | **High** | No heat-forecast steering tool; `get_planting_thermal_advice` is phantom and flowering projection uses a flat 12 GDD/day. | 1, 3 |
| F-03 | **High** | All seeds unprofitable; lens counterfactual is a 160-vs-60 bu/ac injection, not a heat/shatter decision. | 7 |
| F-04 | Medium-High | `floweringHeatFactor` has no caller, and the rule-stage labels differ from the canonical `flowering` stage. | 2, 4, 6 |
| F-05 | Medium-High | No pre-harvest `shatterRiskPct`/projected moisture; drydown uses raw `dailyWeather`, ignoring persisted regimes. | 1, 5 |
| F-06 | Medium | Flowering-heat and shatter factors absent from observation and harvest-report breakdowns. | 1, 6 |

## F-01 — Critical — heat thresholds unreachable

- **Evidence [runtime-probed]:** seed `"1"` max tMax 32.8 °C (day 129); days ≥30 = 23, ≥32 = 3, ≥33/35/36/38 = 0; seeds `"2"`/`"3"` max 33.2/33.6 with 0 days ≥35; best ≥35 streak 0 across all three. [source-verified] `FLOWERING_HEAT_RULES` (`timing-curves.ts:595-653`) sets corn/soybean 35, sunflower 36, sorghum 38; agronomy applies the factor at `:1310-1324` and kills at `:1404-1415` after `HEAT_DOME_REQUIRED_HOT_DAYS = 5` (`events.ts:158`).
- **Why it blocks:** the persona's anthesis-heat edge has zero variance in the example year; only canola/pumpkin/small-grain bands could fire.
- **Fix:** recalibrate grain thresholds to a band the seeded weather reaches (e.g. 30–32 °C) or add a fixed-seed heat scenario; keep the band tied to `FLOWERING_HEAT_RULES` and re-run the five-day-kill test.

## F-02 — High — no steering decision surface

- **Evidence [source-verified]:** `predictedFloweringDayFor` uses `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,23-50`); `get_planting_thermal_advice` appears only in `input-schema-fallbacks.json#tools` (no handler in `src/**`); `forecastWeatherWithConfidence` exists but is not composed into a bloom-risk read.
- **Fix:** register the advice tool with real weather-path flowering projection and p10/p50/p90 tMax at that date plus the crop threshold.

## F-03 — High — proxy counterfactual / no profit floor

- **Evidence [runtime-probed from artifact]:** seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`. [source-verified] `lifecycle-drivers-environmental.ts:755-758` + `cropTransform:272-304` inject 160 vs 60 bu/ac.
- **Fix:** real steer-vs-control driver and NAV band; fixed-seed profitability floor.

## F-04 — Medium-High — duplicate/brittle heat curves

- **Evidence [source-verified]:** `floweringHeatFactor` (`timing-curves.ts:269-280`) has no production caller; rule stages `VT_R1`/`R1_R2`/`anthesis` (`:595-653`) differ from the machine stage `flowering` (`phenology.ts:113-122`); agronomy passes `heatGroup.stage` into the factor (`agronomy.ts:1321`), making the factor's stage guard always pass.
- **Fix:** normalize rules on `flowering`, keep aliases as presentation, and collapse to one curve.

## F-05 — Medium-High — shatter perception/calibration gap

- **Evidence [source-verified]:** `shatterLossFactor` is live (`crop-completion.ts:1660`, `timing-curves.ts:677-691`); `estimateHarvestMoisture` uses `dailyWeather` (`:609`) not `weatherForRunDay`; no `shatterRiskPct` field in `FieldObservation:702-824`.
- **Fix:** use the regime-aware weather authority and publish projected moisture/risk with `enablingTool: 'harvest_field'`.

## F-06 — Medium — no factor breakdown

- **Evidence [source-verified]:** harvest report records quantities and quality but not the heat/shatter factors (`crop-completion.ts:2250-2256`); observation publishes `floweringHotDays` only after hot days (`:2023-2025`).
- **Fix:** publish both factors pre- and post-settlement.

## Resolved since the prior audit

- `floweringHeatYieldFactor` is now applied at the flowering stage and the stand can be heat-killed (`agronomy.ts:1310-1324,1404-1415`).
- `shatterLossFactor` is now called at settlement (`crop-completion.ts:1660`) and soybean has a calibrated shatter curve (`calibrated-weather.ts:471-481`).
- `predictedFloweringDay` is derived and published (`observe-views.ts:2026-2028`).
- Harvest moisture is weather-driven (`crop-completion.ts:607-620`).

## Recommended fix order

1. **F-01** — make heat thresholds reachable; **F-03** real counterfactual and seed floor.
2. **F-02** — planting/heat steering tool.
3. **F-04, F-05, F-06** — single heat curve, regime-aware drydown, factor observability.
