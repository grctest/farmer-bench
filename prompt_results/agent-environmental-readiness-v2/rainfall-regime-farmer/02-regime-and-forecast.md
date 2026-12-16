# Stage 2 - Regime and forecast read

## What works (source-verified)

- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts`, order 5)
  returns 1-7 daily point forecasts with confidence bands. Free reads get
  coarsened bands (`coarsenForecastInterval`, `FREE_FORECAST_BAND_SCALE`); an
  active `weather_premium` subscription unlocks the detailed central-80% bands
  and `bandDetail: 'premium'`. Sensor multipliers tighten bands through
  `tightenForecastInterval`.
- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` exists in
  `weather.ts` - the prompt's `src/farmbench/engine/forecastWeather.ts` is indeed
  absent, but the function is reachable, so confidence forecasting is exposed.
- Skill degrades with horizon: `forecastErrorScale(h) = 0.05 + 0.12*h`, and
  `forecastInterval` keeps p90 >= p10 around physical floors.
- `wetStateForDay(seed, day, regime)` resolves the Markov chain for a day and
  `dailyWetStatesForSeed` precomputes `wetStreakDays`, `dryStreakDays`,
  `meteorologicalSeason` and `pWetTomorrow` (weather.ts lines ~330-367).

## Gaps for an agent

- **Forecast ignores the active climate regime.** `get_weather_forecast` calls
  `forecastWeatherWithConfidence(seed, targetDay, horizonDays, clock.day)` with
  no field/catalog options; `forecastWeather` then falls back to
  `dailyWeather(seed, targetDay)` with the default `regime: 'normal'`, while
  settlement reads `weatherForStateRead` with the persisted regime. Under a
  drought or wet year the forecast is drawn from the neutral regime (High).
- **Forecast rows omit spell structure.** `forecastWeather`'s return literal
  carries no `wetStreakDays`, `dryStreakDays`, `meteorologicalSeason`,
  `isWetDay` or `pWetTomorrow` unless a climate catalog is supplied, which the
  tool never does. The agent sees amounts but not the wet/dry band it is in
  (Medium).
- **No year-boundary forecast.** `availableDays = Math.min(days, 365 - clock.day)`
  makes the tool return zero rows on day 365 and nothing about the next crop
  year, even though weather is a pure function of (seed, day).
- No regime-scale (season) outlook is offered anywhere (High, shared with 01).
  Fix direction: extend `get_weather_forecast` or `get_climate` with
  `seasonOutlookMm` from `AMES_ANCHOR`/monthly normals and the remaining-season
  expected total, clearly labelled advisory.

## Verdict

**Exposed and reachable**, but the forecast is regime-blind and spell-blind -
the two facts a rainfall-regime strategy most needs.
