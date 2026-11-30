# Findings and fixes — humidity / leaf-wetness disease farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: humidity/leaf-wetness-driven disease pressure only.

## Current findings

### F1 — High [S][A] Profit lens is a fixed careful/control proxy, not a treated-vs-neglected proof
`lensCounterfactuals['humidity-leaf-wetness-disease-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:781-786`) uses `cropLens(..., 160, 65, ['dry-canopy','disease'])`, an injected yield pair, with no seed-specific profitability floor asserted. **Fix:** paired run toggling only scouting/spray timing under the same seed, asserting positive net benefit for the careful arm. **Positive regression:** careful arm NAV > neglected arm NAV at seed 1 with identical weather. **Negative regression:** two arms with equal treatment timing return equal NAV.

### F2 — Medium-High [S] Greenhouse humidity settlement is regime-blind
`greenhouse-climate.ts:224,258,281,349` uses raw `dailyWeather(seed, day)` while the live settlement/observation path uses `weatherForRunDay`, so a heat/drought regime changes crop weather but not the RH blended into the greenhouse disease factor. **Fix:** thread `state.climate`/`yearIndex` into `greenhouseDiseaseFactorForDay` and its callers, keeping `dailyWeather` only as the generator. **Positive regression:** the same seed under a wet vs dry regime yields different greenhouse disease factors. **Negative regression:** a neutral regime leaves the factor unchanged.

### F3 — Medium [S] Wetness is single-day and its threshold is invisible
`leafWetnessHours` (`pests.ts:473-498`) uses only current-day rain and tMin, with no carry-over across consecutive wet days; `PEST_PROFILES[...].leafWetnessThresholdHours` (10–16 h) is not published in `FieldObservation`, and `crop-zones.ts:1496-1500` only selects a `kind === 'disease'` profile, so other susceptible crops get zero pressure. **Fix:** bounded consecutive-wet-day accumulator plus a published threshold/adequacy flag and disease profiles for remaining susceptible crops. **Positive regression:** a two-day drizzle produces more wetness hours than a single day with the same total. **Negative regression:** a crop without a disease profile still reports a neutral, not zero-by-omission, pressure.

### F4 — Medium [S] Greenhouse control is coarse with no pressure read
`greenhouse-climate.ts:225` uses a fixed exchange (0.35 vent / 0.12 otherwise) and three modes; no `greenhouseDiseaseRisk` is published in observation. **Fix:** add an optional bounded vent-rate argument and publish `greenhouseDiseaseRisk` with `enablingTool: 'manage_greenhouse'`. **Positive regression:** raising the vent rate lowers observed greenhouse disease risk. **Negative regression:** closed mode retains the highest bounded risk.

## Resolved since the prior audit

- **Former Y-01 — pressure is post-settlement only:** RESOLVED. `pestForecastAlerts` (`engine/observe-alerts.ts:1433`) computes next-day pressure from `forecastWeatherWithConfidence` plus `leafWetnessHours` and is published in `observe-views.ts:2864`; `pestAdvisoryPressure` (`pests.ts:634`) is consumed by `field-work-advisory.ts:164`. [S]
- **Former Y-01 (narrowed) — no economic threshold:** RESOLVED. `scout_field` publishes `epidemiology.economicThreshold` (`tools/registry/field-work.ts:710`) from `pestTreatmentDecision`. [S]
- **Former Y-03 — severity factor had no production caller:** RESOLVED. `crop-completion.ts` settles humidity infection for corn/soybean and dry-bean sclerotinia. [S]
- **Former Y-04 (observation side) — regime-blind observation:** RESOLVED. `observe-views.ts` uses `weatherForRunDay` with `dailyWeather` as a try/catch fallback; the residual is the greenhouse path (F2). [S]

## Verified working (not findings)

`relativeHumidityForDay` (`weather.ts:416-444`) is non-neutral and seeded-variable; `leafWetnessHours` blends rain and dew; `diseaseInfectionPressure` (`pests.ts:504-540`) is 0..1; `fieldPestQuality` folds pressure into quality (`agronomy.ts:1150-1164`); `scout_field`/`spray_field` mutate disease state; greenhouse factor is settled (`agronomy.ts:1154-1158`). No runtime probe or artifact regeneration.
