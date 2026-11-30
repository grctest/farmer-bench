# Findings and fixes — rainfall-regime farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: calibrated precipitation structure only.

## Current findings

### F1 — High [S] No season-scale regime/anchor-gap read tool
`buildObservation` publishes `dailyAnchorGapMm`, `seasonAnchorGapMm` and `solarAnchorGapMj` (`src/farmbench/engine/observe-views.ts:1233-1241`) and per-field `seasonPrecipMm` (`:1611-1619`), but no tool returns realized mm, day-prorated expected mm, signed precipitation gap and solar gap together; `get_weather_forecast` (`tools/registry/observe.ts`) returns only point/confidence rows. **Fix:** add `get_weather_regime_status` backed by `amesPrecipitationAnchorGapForSeason` and `amesSolarAnchorGapMm`. **Positive regression:** a mid-season call returns realized mm, prorated expected mm and a signed gap matching `observe-views.ts`. **Negative regression:** two seeds with different realized rain return different signed gaps; a seed at the anchor returns ~0.

### F2 — Medium [S] Forecast rows omit band, streak and regime fields
`get_weather_forecast` (`tools/registry/observe.ts:488-565`) emits `targetDay`, `horizonDays`, `point`, `confidence`, `bandDetail`, while `DailyWeather` (and `wetStateForDay`) publish `band`-relevant fields, `wetStreakDays`, `dryStreakDays` and `meteorologicalSeason`. An agent cannot read the regime from the forecast. **Fix:** add `band`, `wetStreakDays`, `dryStreakDays` and `pWetTomorrow` to each row from `wetStateForDay(seed, targetDay, regime)`. **Positive regression:** a wet-regime day shows non-zero `wetStreakDays` in the tool. **Negative regression:** a dry-regime day shows zero wet streak and a positive dry streak.

### F3 — Medium [S][A] Profit lens is a generic soil proxy; reference seeds unprofitable
`lensCounterfactuals['rainfall-regime-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:699-704`) is `soilLens(..., FERTILE, DEPLETED, ['wet-regime','dry-regime'])`, carrying the shared soil-lens delta; the three published reference seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** regime-aware driver holding soil constant, plus a profitable seed. **Positive regression:** wet-regime arm NAV differs from dry-regime arm at fixed soil. **Negative regression:** equal-rain arms with only soil changed reproduce the old shared delta (proxy remains).

### F4 — Low [S] Stale `get_climate` description and provisional Markov convention
`get_climate` in `tools/registry/advanced-systems.ts` still describes an empty regime in "year zero" while `weather.ts` draws a real catalog-backed regime for year 0; `WET_DRY_MARKOV` (`calibrated-weather.ts:132-149`) still flags its pair convention provisional. **Fix:** rewrite the description to match live behavior and resolve the source convention. **Positive regression:** tool description matches `weather.ts` year-0 draw. **Negative regression:** description still claims an empty regime when a regime label is present.

## Resolved since the prior audit

- **Former F1 — wet/dry spell chain not regime-conditioned:** RESOLVED. `wetStateForDay(seed, day, regime)` (`src/farmbench/engine/weather.ts:271,352`) now takes the regime, and `WET_REGIME_PROBABILITY_MULTIPLIER` (`calibrated-weather.ts`) conditions the wet draw. [S]
- **Former H-1 — one-day rain conflated with cumulative anchor gap:** RESOLVED. `observe-views.ts:1233-1241` separates `dailyAnchorGapMm` from `seasonAnchorGapMm`; the field view uses `seasonPrecipMm` (`:1611-1619`). [S]
- **Former M-1 — anchor helpers had no production caller:** RESOLVED. `amesPrecipitationAnchorGapForSeason`/`amesSolarAnchorGapMm` are called in `observe-views.ts` and `weather.ts`. [S]

## Verified working (not findings)

Ames anchor, wet/dry Markov table and Gamma bands feed `dailyWeather` (`weather.ts:322-356`); `coherentRegimeSequence` suppresses whiplash (`calibrated-weather.ts`); `weatherYearFor` and `wetStateForDay` are live helpers; trafficability and ET-deficit stress gate real work and yield. No runtime probe, provider or artifact regeneration.
