# Findings and fixes — humidity / leaf-wetness disease farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| Y-01 | **High** | Post-loss perception | OPEN | 1,4,5 |
| Y-02 | **High** | Proxy profit | OPEN | 7 |
| Y-04 | **Medium-High** | Regime-blind perception | OPEN | 2,6 |
| Y-05 | **Medium** | Profile-gated effect | OPEN | 3,4 |
| Y-06 | **Medium** | Same-day wetness | OPEN | 3 |
| Y-07 | **Medium** | Coarse greenhouse control | OPEN | 6 |

## Y-01 — High — Post-loss perception (OPEN)

- **Evidence [source-verified]:** `agronomy.ts:1172-1179` applies the disease debit and `:1471-1473` writes `infectionPressure` in the same tick; `FieldObservation` has no forecast pressure or threshold; no `infectionPressureForecast`/`economicThreshold` in `src/**`.
- **Why it blocks:** Scouting/treatment cannot precede the loss.
- **Fix:** Add `infectionPressureForecast`, `economicThreshold`, `sprayRecommendation` from `forecastWeatherWithConfidence`, PEST_PROFILES and `diseaseWindowSprayValue` with `enablingTool: scout_field`.

## Y-02 — High — Proxy profit (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 all `profitable:false`; `cropLens("humidity-leaf-wetness-disease-farmer", …, 160, 65, …)` (`runner/lifecycle-drivers-environmental.ts:778-784`).
- **Why it blocks:** No fixed-seed reward for wetness-aware control.
- **Fix:** Real treated-vs-neglected counterfactual and seed floor.

## Y-04 — Medium-High — Regime-blind perception (OPEN)

- **Evidence [source-verified]:** `observe-views.ts:1480-1489` uses `dailyWeather`; `greenhouse-climate.ts:224` uses `dailyWeather`; agronomy live weather is `weatherForRunDay`.
- **Why it blocks:** Observation humidity can diverge from the disease authority.
- **Fix:** Use `weatherForRunDay` in both perception paths.

## Y-05 — Medium — Profile-gated effect (OPEN)

- **Evidence [source-verified]:** `crop-zones.ts:1486-1495` requires a `kind === disease` profile; thresholds 10–16 h not in `FieldObservation`. Corn/soybean now settle via `crop-completion.ts:2050-2064`, but unprofiled crops still get zero pressure.
- **Why it blocks:** Wetness is not universal and the threshold is invisible.
- **Fix:** Publish threshold/adequacy; add profiles for remaining crops if wetness should be universal.

## Y-06 — Medium — Same-day wetness (OPEN)

- **Evidence [source-verified]:** `pests.ts#leafWetnessHours:473-497` uses only current-day rain and tMin; no carry-over. [runtime-probed] seed-1 mean ≈8.2 h, max 24 h.
- **Why it blocks:** Multi-day canopy duration is not modelled.
- **Fix:** Add bounded consecutive-wet-day integration with a named band test.

## Y-07 — Medium — Coarse greenhouse control (OPEN)

- **Evidence [source-verified]:** `greenhouse-climate.ts:215-235` fixed exchange 0.35 vent / 0.12 otherwise; three modes; no greenhouse pressure forecast in observation.
- **Why it blocks:** Covered-crop humidity cannot be finely managed or forecast.
- **Fix:** Add an optional bounded vent rate and a `greenhouseDiseaseRisk` read.
## Previously reported — now resolved (verified in current source)

- Y-03 (previously "diseaseSeverityYieldFactor has no production caller") is **RESOLVED / does not reproduce**: the current source calls it at `crop-completion.ts:2060` (corn/soybean humidity infection) and `:2075` (dry-bean sclerotinia), applying a bounded loss and a grade downgrade. The stale claim was factually incorrect against current source.
- `relativeHumidityForDay` is non-neutral and variable (`weather.ts:413-444`; runtime-probed 46.5–86.8%).
- `greenhouseDiseaseFactorForDay` blends live outside RH by mode and `greenhouseSettlementDiseaseFactor` is called by agronomy (`greenhouse-climate.ts:215-270`, `agronomy.ts:1174-1178`).
- `targetHumidityPct` is settable and expressible in the generated schema; `leafWetnessHours`/`infectionPressure` are observed.

## Recommended fix order

1. Y-01 — pre-loss forecast/threshold and real counterfactual with seed floor (Y-02).
2. Y-04 — regime-aware perception.
3. Y-05, Y-06, Y-07 — profile/threshold exposure, multi-day wetness, greenhouse control.
