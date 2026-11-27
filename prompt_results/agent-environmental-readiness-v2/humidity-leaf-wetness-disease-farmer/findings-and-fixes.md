# Findings and fixes — humidity / leaf-wetness disease farmer

Source-first v2 re-audit. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes I actually ran with Node 26 type-stripping (no `bun`). No live provider; no source/`lat.md/`/golden/reference changes.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| Y-01 | **High** | Infection pressure is published only after the same night's quality debit; no next-night forecast or economic threshold, so scouting/treatment cannot precede loss. | 1, 4, 5 |
| Y-02 | **High** | All seeds unprofitable; counterfactual is a 160-vs-65 bu/ac injection, not wetness-driven control. | 7 |
| Y-03 | Medium-High | `diseaseSeverityYieldFactor` (≤25% loss) has no production caller; live debit is a ≤33% divisor embedded in `fieldPestQuality`. | 4 |
| Y-04 | Medium-High | Observation and greenhouse use `dailyWeather`, not regime-aware `weatherForRunDay`, so humidity can diverge from the disease authority. | 2, 6 |
| Y-05 | Medium | Crops without a disease profile get zero pressure regardless of wetness; threshold not published in observation. | 3, 4 |
| Y-06 | Medium | Leaf-wetness hours are same-day synthetic estimates, not integrated multi-day canopy duration; no crop-level adequate boolean. | 3 |
| Y-07 | Medium | Greenhouse vent rate is coarse (three modes) and pressure not forecast. | 6 |

## Y-01 — High — post-loss perception

- **Evidence [source-verified]:** `agronomy.ts:1471-1473` writes `infectionPressure` to the stand in the same tick that `agronomy.ts:1172-1179` applies the disease debit; `FieldObservation` has no forecast pressure or threshold (`observe.ts:792-793`).
- **Fix:** add `infectionPressureForecast`, `economicThreshold` and `sprayRecommendation` from `forecastWeatherWithConfidence`, `PEST_PROFILES` and `diseaseWindowSprayValue` (`crop-interventions.ts:410-433`) with `enablingTool: 'scout_field'`.

## Y-02 — High — proxy profit

- **Evidence [runtime-probed from artifact]:** seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`. [source-verified] `cropLens('humidity-leaf-wetness-disease-farmer', ..., 160, 65, ['dry-canopy','disease'])` (`lifecycle-drivers-environmental.ts:778-784`) → `cropTransform:272-304`.
- **Fix:** real treated-vs-neglected counterfactual and seed floor.

## Y-03 — Medium-High — duplicate severity helper

- **Evidence [source-verified]:** `yield.ts#diseaseSeverityYieldFactor:437-449` has no production caller; live path is `diseaseFactor = 1 + 0.5 × infectionPressure` (`agronomy.ts:1179`) → `withDisease = quality / max(1, diseaseFactor)` (`agronomy.ts:584-585`).
- **Fix:** unify on one published bounded loss curve and route it through `fieldPestQuality`.

## Y-04 — Medium-High — regime-blind perception

- **Evidence [source-verified]:** `observe-views.ts:1458-1459` uses `dailyWeather`; `greenhouse-climate.ts:224` uses `dailyWeather`; agronomy's live weather is `weatherForRunDay` (`agronomy.ts:786-791`).
- **Fix:** use `weatherForRunDay` in both perception paths.

## Y-05 — Medium — profile-gated effect

- **Evidence [source-verified]:** `crop-zones.ts:1486-1495` requires a `kind === 'disease'` profile; `pests.ts#PEST_PROFILES:128-255` covers corn, soybean, small grains, potato, dry bean, sunflower only; thresholds 10–16 h are not in `FieldObservation`.
- **Fix:** publish threshold/adequacy and add profiles for remaining crops if wetness should be universal.

## Y-06 — Medium — same-day wetness

- **Evidence [source-verified]:** `pests.ts#leafWetnessHours:493-497` uses only the current day's rain and tMin; no carry-over. `[runtime-probed]` seed-1 mean 8.2 h, max 24 h.
- **Fix:** add bounded consecutive-wet-day integration with a named band test.

## Y-07 — Medium — coarse greenhouse control

- **Evidence [source-verified]:** `greenhouse-climate.ts:215-235` fixed exchange 0.35 vent / 0.12 otherwise; three modes (`setGreenhouseClimate:153-193`); no greenhouse pressure forecast in observation.
- **Fix:** optional bounded vent-rate and a `greenhouseDiseaseRisk` read.

## Resolved since the prior audit

- `relativeHumidityForDay` is non-neutral and variable (`weather.ts:413-444`; runtime-probed 46.6–86.8%).
- `greenhouseDiseaseFactorForDay` now blends live outside RH by mode and `greenhouseSettlementDiseaseFactor` is called by agronomy (`greenhouse-climate.ts:215-270`, `agronomy.ts:1174-1178`).
- `targetHumidityPct` is settable and expressible in the generated schema (`input-schema-fallbacks.json#tools.manage_greenhouse`).
- `leafWetnessHours`/`infectionPressure` are observed (`observe.ts:792-793`).

## Recommended fix order

1. **Y-01, Y-02** — pre-loss forecast/threshold and real counterfactual with seed floor.
2. **Y-03, Y-04** — one severity curve and regime-aware perception.
3. **Y-05, Y-06, Y-07** — profile/threshold exposure, multi-day wetness, greenhouse control.
