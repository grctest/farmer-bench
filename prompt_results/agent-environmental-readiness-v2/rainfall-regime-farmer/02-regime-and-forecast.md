# Stage 2 — Regime and forecast read

**Question.** Are wet/dry state, rain bands and forecast confidence actually
exposed — and do they describe the *same* world the farm will settle against?

**Evidence.** Source-verified; runtime not re-probed.

## Intended design

`lat.md/weather.md#Forecasts` defines `WeatherForecast`/`ForecastInterval` and
says `forecastWeatherWithConfidence` wraps a point in p10/p50/p90 using
`CENTRAL_80_Z`, with `forecastInterval` careful about signed values. The doc
states this “is the uncertainty surface an agent sees through the observation
tools” and that `publishedForecastBand` copies every variable into a band.
`lat.md/weather.md#Climate regimes` says catalog probabilities and the Markov
multiplier are applied exactly once through the persisted regime. The prompt
notes that `src/farmbench/engine/forecastWeather.ts` is absent — confidence
forecasting must be reachable in `weather.ts`.

## What works (source-verified)

- Confidence forecasting is reachable: `weather.ts#forecastWeatherWithConfidence`
  (lines 691–737) calls `forecastWeather` and builds all seven p10/p50/p90
  intervals; `weather.ts#CENTRAL_80_Z = 1.2815515655446004` (line 238).
- `tools/registry/observe.ts#get_weather_forecast` (500–622) returns point
  forecasts with premium central-80 bands when a `weather_premium` subscription
  is active, coarse bands otherwise, plus `enablingTool: 'subscribe'`. The
  subscription and tool are registered (prior report "checked and working").
- The observation's own 3-day `forecastOutlook`
  (`observe-views.ts#projectWeatherView` 2350–2368) calls
  `observe-alerts.ts#forecastBandDay` **with** `climate` and `yearIndex`, so the
  outlook is regime-aware. The field `weatherOutlook` (observe-views.ts
  3782–3801) also passes `climate`, `fieldId` and `yearIndex`.
- `observe-alerts.ts#publishedForecastBand` (2095–2111) copies each confidence
  interval into `PublishedForecastBandDay` with
  `basis: 'advisory-forecast'`, `settlementInput: false` and the
  `FORECAST_UNCERTAINTY_LABEL`; settlement reads executed weather, never a
  forecast.
- `weather.ts#wetStateForDay` (356–367) materialises one day's
  `wet`, `previousDayWet`, `wetStreakDays`, `dryStreakDays`, `season` and
  `pWetTomorrow`; the weather view republishes them as today's `forecastBand`
  (observe-views.ts 2370–2383).

## What is broken or missing for the agent

1. **The 7-day public forecast is regime-blind.** `get_weather_forecast`
   (`tools/registry/observe.ts` 555–560) calls
   `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)`
   with no `ForecastFieldOptions`. `forecastWeather` then falls back to
   `dailyWeather(seed, targetDay)` (weather.ts 647–648) with default
   `regime: 'normal'`; settlement uses `weatherForStateRead` with the persisted
   regime (weather.ts 2125–2163, agronomy.ts 1267–1274). In a drought or wet year
   the two public forecasts for the same day disagree — exactly the year a
   rainfall strategy is paid for reading. → Finding **H1**.
2. **Field context is silently discarded.** The fallback schema advertises
   `fieldId`/`field_id` and `yearIndex`/`year_index` for this tool, but the
   handler never reads them, so an agent cannot request a field-local forecast.
   The catalog branch of `forecastWeather` also uses a phantom field id
   `'forecast'` (weather.ts 643), which applies field-microclimate noise to a
   non-existent field. → Finding **H1**.
3. **Forecast rows carry no band or spell structure.** `forecastWeather`'s
   return literal (weather.ts 670–687) has no `wetStreakDays`, `dryStreakDays`,
   `wetState`, or `meteorologicalSeason`; `isWetDay`/`pWetTomorrow` are added only
   when `field.climateCatalog !== undefined` (684–686), which the tool never
   supplies. `PublishedForecastBandDay` (observe-alerts.ts 2066–2079) has no band
   or streak fields either. The agent sees amounts but not the wet/dry band
   ahead. → Finding **H4**.
4. **The forecast window cannot cross the year boundary.**
   `availableDays = Math.min(days, 365 - state.clock.day)` (observe.ts 529) and
   `forecastWeather` rejects `targetDay > 365` (weather.ts 611–619). On day 365
   the tool returns `code: 'OK'` with an empty `forecasts` array. → folded into
   **H1**.
5. **Forecast skill feedback is regime-blind.** `submit_forecast` and
   `get_forecast_calibration` (`tools/registry/info-economy.ts` 1315–1320,
   1376–1390) call `forecastCalibrationReport` and
   `forecastIntervalCoverageAllVariables` without `state.climate`, even though
   both functions accept an optional `climate` argument
   (`engine/marketing-plan.ts` 466–472, 628–634) and resolve truth through
   `weatherForRunDay` with it. MAE/bias/coverage therefore measure weather the
   farm never experienced. → Finding **M3**.

## Fix

- In `forecastWeather`'s no-field branch replace `dailyWeather(seed, targetDay)`
  (weather.ts 648) with
  `weatherForRunDay({ seed, climate: field?.climate, yearIndex: field?.yearIndex ?? 0, day: targetDay })`;
  in `get_weather_forecast` pass
  `field: { climate: state.climate, yearIndex: state.clock.yearIndex }` plus a
  real `fieldId` when the caller supplies one. Remove the phantom `'forecast'`
  id. Add `regime` to each published row.
- Publish `isWetDay`, `previousDayWet`, `wetStreakDays`, `dryStreakDays`,
  `pWetTomorrow` and `meteorologicalSeason` on each forecast row from
  `wetStateForDay(seed, targetDay, regime)` (or from truth when resolved),
  labelled advisory with `settlementInput: false`; extend
  `PublishedForecastBandDay` in `observe-alerts.ts` accordingly.
- Wrap the target day into the next `yearIndex` and include it in the row, or
  return an explicit `FORECAST_WINDOW_EXHAUSTED` code instead of an empty OK.
- Pass `state.climate` and `context?.catalog?.climate` into both calibration
  calls in `info-economy.ts`.
