# Findings and fixes — humidity / leaf-wetness disease farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every stale finding was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| Y-01 | High | Pressure is post-settlement, not a pre-loss forecast | OPEN (narrowed) | 1,4,5 |
| Y-02 | High | Profit uses fixed proxy counterfactual | OPEN | 7 |
| Y-04 | Medium-High | Greenhouse RH is regime-blind | OPEN (narrowed) | 2,6 |
| Y-05 | Medium | Wetness effect is disease-profile-gated and threshold invisible | OPEN | 3,4 |
| Y-06 | Medium | Leaf wetness is single-day only | OPEN | 3 |
| Y-07 | Medium | Coarse greenhouse control, no pressure forecast | OPEN | 6 |

## Y-01 — High — Post-loss pressure (OPEN, narrowed)

- **Evidence [source-verified]:** `agronomy.ts:1453-1454` writes `infectionPressure` in the debit tick; `pestEpidemiologyAdvice` (`tools/registry/field-work-advisory.ts:151-159`) derives pressure from `stand.infectionPressure ?? 1-quality`; no `infectionPressureForecast` symbol in `src/**`.
- **Narrowed:** the prior claim "no `economicThreshold` in `src/**`" is **resolved** — `scout_field` now publishes `epidemiology.economicThreshold` via `field-work.ts:622-628`.
- **Fix:** add a forecast branch to `pestEpidemiologyAdvice` using `forecastWeatherWithConfidence` + `PEST_PROFILES`, published as `infectionPressureForecast` with `enablingTool: 'scout_field'`.

## Y-02 — High — Proxy profit (OPEN)

- **Evidence [committed-artifact]:** `cropLens('humidity-leaf-wetness-disease-farmer', …, 160, 65, …)` in `runner/lifecycle-drivers-environmental.ts:781-786`; helper at `:444-453`.
- **Fix:** paired seed-1 runs toggling only scouting/spray timing; assert positive net benefit for the careful arm.

## Y-04 — Medium-High — Regime-blind greenhouse humidity (OPEN, narrowed)

- **Evidence [source-verified]:** `greenhouse-climate.ts:224,258,281,349` uses `dailyWeather`; settlement weather in agronomy is `weatherForRunDay`.
- **Narrowed:** the observation side is **resolved** — `observe-views.ts:2144` now uses `weatherForRunDay({ seed, climate, yearIndex, day })` with `dailyWeather` only as a try/catch fallback (`:2152`).
- **Fix:** thread `state.climate`/`yearIndex` into `greenhouseDiseaseFactorForDay` and its callers.

## Y-05 — Medium — Profile gate and hidden threshold (OPEN)

- **Evidence [source-verified]:** `crop-zones.ts:1496-1500` requires `candidateProfile?.kind === 'disease'`; `leafWetnessThresholdHours` is not in `FieldObservation` (`observe-views.ts:1786-1791`).
- **Fix:** publish the threshold/adequacy flag; add disease profiles for remaining crops if wetness should be universal.

## Y-06 — Medium — Same-day wetness (OPEN)

- **Evidence [source-verified]:** `pests.ts#leafWetnessHours:473-498` uses only current-day rain and tMin; **[runtime-probed]** seed-1 max 24 h.
- **Fix:** bounded consecutive-wet-day integration with a named band test.

## Y-07 — Medium — Coarse greenhouse control (OPEN)

- **Evidence [source-verified]:** `greenhouse-climate.ts:225` fixed exchange `0.35`/`0.12`, three modes; no `greenhouseDiseaseRisk` in observations.
- **Fix:** optional bounded vent rate plus a `greenhouseDiseaseRisk` read.

## Now resolved (verified in current source)

- **Y-03** (`diseaseSeverityYieldFactor` had no production caller) — resolved; still called from `crop-completion.ts` for corn/soybean humidity infection and dry-bean sclerotinia.
- **Y-01, Y-04 partial fixes** as described above: `economicThreshold`/epidemiology surfaced by `scout_field`; observation weather now regime-aware.
- `relativeHumidityForDay` is non-neutral/variable (`weather.ts:416-444`; runtime-probed 46.6–86.8%) and `greenhouseSettlementDiseaseFactor` is consumed by agronomy — not findings.

## Recommended fix order

1. Y-01 + Y-02 (forecast before loss and real counterfactual), 2. Y-04/Y-05/Y-07, 3. Y-06.
