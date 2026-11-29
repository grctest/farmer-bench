# Findings and fixes — rainfall-regime farmer (re-run against current source)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact. Resolved items are retained only to make the re-audit explicit.

## Current findings

### F1 — High [S] Wet/dry spell chain is not regime-conditioned
`dailyWetStatesForSeed(seed)` (`src/farmbench/engine/weather.ts:231-263`) takes only `seed`; `pWet = wetProbability(season, previousDayWet)` (`:239`). Regime multipliers are applied afterwards by `applyClimateRegimeState` (`:1547-1600`), so `isWetDay`, `wetStreakDays`, `dryStreakDays` and `pWetTomorrow` never change under a wet/dry regime — only amounts do. **Fix:** pass the regime into `wetProbability`, key `WET_STATE_CACHE` on `(seed, regime)`, and add a metamorphic test against `wetDayStationaryProbability` (`calibrated-weather.ts:168`).

### F2 — Medium [S] No season-scale regime/anchor-gap read tool
The anchor gaps are published inside `buildObservation` (`observe-views.ts:1233-1241`, `:1613-1619`), but no tool returns realized mm, day-prorated expected mm, signed precipitation gap and solar gap together. `get_climate` publishes regime/history only (`tools/registry/advanced-systems.ts:1950-1975`) and `get_weather_forecast` returns point/confidence rows. **Fix:** add `get_weather_regime_status` backed by `amesPrecipitationAnchorGapForSeason` and `amesSolarAnchorGapMm`.

### F3 — Medium [S][R] Forecast omits regime, band and streak fields
`get_weather_forecast` (`tools/registry/observe.ts:488-565`) emits `targetDay`, `horizonDays`, `point`, `confidence`, `bandDetail`; a runtime probe confirmed those exact keys. `DailyWeather` publishes `band`-relevant fields, `wetStreakDays`, `dryStreakDays`, `meteorologicalSeason` (`weather.ts:397-403`) but they are not surfaced. `WET_DRY_MARKOV` still flags its pair convention provisional (`calibrated-weather.ts:132-149`). **Fix:** add `band`, `wetStreakDays` and `dryStreakDays` from `wetStateForDay(seed, targetDay)` to each forecast row; resolve the source convention and update `lat.md/weather.md#Daily weather`.

### F4 — Medium [S][A] Counterfactual is a generic soil proxy; no profitable year
`lensCounterfactuals.rainfall-regime-farmer` (`scripted-year-baseline.json:422-429`, seed 3, delta 142,479, pass true) is `soilLens(..., FERTILE, DEPLETED, ['wet-regime','dry-regime'])` (`lifecycle-drivers-environmental.ts:698-704`) and shares hashes with five other lenses. All three reference seeds are unprofitable (`:21,:31,:41`). **Fix:** regime-aware driver holding soil constant; publish a profitable seed and label the generic delta a proxy.

### F5 — Low [S] Stale `get_climate` description
`advanced-systems.ts:1955-1956` says an empty regime is returned in "neutral year zero", while `weather.ts:848,1021` states the scored year zero draws a real catalog-backed regime. **Fix:** rewrite the description to match the live behavior.

## Now fixed since the previous audit

- **Former H-1 — one-day rain conflated with cumulative anchor gap:** RESOLVED. `observe-views.ts:1233-1241` separates `dailyAnchorGapMm` from `seasonAnchorGapMm`; the field view uses `seasonPrecipMm` (`:1611-1619`). [S]
- **Former M-1 — anchor-gap helper had no production caller:** RESOLVED. `amesPrecipitationAnchorGapForSeason` and `amesSolarAnchorGapMm` are called in `observe-views.ts` (`:1233,:1237,:1241,:1615`) and `weather.ts:1671`. [S]

## Verified working (not findings)

Ames anchor, Markov table and Gamma bands are consumed by `dailyWeather` (`weather.ts:322-356`) with amount scaling clamped to `[0.2,3]`; whiplash suppression via `coherentRegimeSequence` (`calibrated-weather.ts:112-128`); runtime probe: anchor gap 154 mm, day-183 prorated gap +19.19 mm, convective correlation 1.0/0.368/0.135 at 0/8.5/17 km [R]; trafficability and ET-deficit stress gate real work and yield [S]. No provider invoked; no source, config or artifact modified.
