# Stage 2 - Regime and forecast read

Wet/dry state, rain bands and confidence exposed through the forecast tool.

## What works

- `get_weather_forecast` returns up to seven daily point forecasts with
  central-80% bands for temperature, precipitation, et0, solar and wind
  (`src/farmbench/tools/registry/observe.ts:493-619`). A `weather_premium`
  subscription unlocks the detailed bands; free reads get a coarsened band with
  `bandDetail: 'coarse'` and the `subscribe` enabling tool. `source-verified`.
- `forecastWeatherWithConfidence` is defined in
  `src/farmbench/engine/weather.ts:646`; the separate
  `src/farmbench/engine/forecastWeather.ts` file is genuinely absent, but the
  implementation lives in `weather.ts`, so confidence forecasting is
  reachable (`get_weather_forecast` calls it at `observe.ts:551-556`).
  `source-verified`.
- Forecast error scales with horizon
  (`forecastErrorScale = 0.05 + 0.12 * horizonDays`,
  `src/farmbench/engine/weather.ts:1718-1721`), and `forecastInterval` keeps
  signed values honest at physical floors (`weather.ts:1723+`).
  `source-verified`.
- The observation's `forecastBand` does publish wet streak, dry streak,
  tomorrow's wet probability and the regime
  (`src/farmbench/engine/observe-views.ts:1887-1901`). `source-verified`.

## Gaps

- **The forecast tool rows omit the band and streak.** `forecastWeather`
  attaches `isWetDay` and `pWetTomorrow` only when a climate catalog is
  supplied (`src/farmbench/engine/weather.ts:639-642`), and
  `get_weather_forecast` calls it without field options (`observe.ts:551-556`),
  so each row is a point forecast plus confidence bands with no wet/dry
  classification, no `pWetTomorrow`, and no `meteorologicalSeason`.
  `source-verified`.
- The tool exposes no `bandDetail` beyond premium/coarse and no Gamma-band
  identity, so an agent cannot tell whether a forecast row is in the summer
  convective band or the spring stratiform band. `source-verified`.
- At day 365 `availableDays` is 0 and the tool returns `OK` with an empty
  `forecasts` array rather than a terminal code (`observe.ts:525`, `600-616`).
  `source-verified`.

## Agent consequence

Confidence forecasting is reachable and honest, but the regime sequencing the
persona is supposed to act on is not in the forecast rows. The agent gets it
today only from the observation's single `forecastBand` line.
