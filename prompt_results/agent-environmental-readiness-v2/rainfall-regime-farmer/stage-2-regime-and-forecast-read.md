# Stage 2 — Regime and forecast read

The agent reads wet/dry state, rain bands and confidence before fieldwork is committed.

## What works
`forecastWeatherWithConfidence` (`src/farmbench/engine/weather.ts:575-615`) wraps `forecastWeather` in p10/p50/p90 bands and is reachable even though no `forecastWeather.ts` exists. The `get_weather_forecast` tool (`tools/registry/observe.ts:488-565`) returns up to seven point forecasts with confidence bands, a coarse free band and a premium 80% detail flag. A runtime probe confirmed rows contain `targetDay`, `horizonDays`, `point`, `confidence`, `bandDetail`.

## What is broken or missing for an agent
Rows omit the band id, `wetStreakDays`, `dryStreakDays`, `meteorologicalSeason` and `pWetTomorrow` even though `DailyWeather` publishes them (`weather.ts:397-403`). `WET_DRY_MARKOV` still flags its pair convention provisional (`calibrated-weather.ts:132-149`), so a regime read cannot be treated as source-verified calibration.

## Fix
Add the five fields from `wetStateForDay(seed, targetDay)` and `precipitationBandForMonth` to each forecast row; resolve the Markov convention against the source and update `lat.md/weather.md#Daily weather`.

## Evidence
[S] source-verified, [R] runtime-probed. See `findings-and-fixes.md#F3`.

## Renewal (current source)

Stage is partly functional: `forecastWeatherWithConfidence` and `get_weather_forecast` remain live with p10/p50/p90 bands, but rows still omit `band`, `wetStreakDays`, `dryStreakDays` and `pWetTomorrow` published by `DailyWeather`/`wetStateForDay` (`weather.ts`). This is finding F2; `WET_DRY_MARKOV` is still marked provisional.
