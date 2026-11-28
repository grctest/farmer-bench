# Stage 2 — Radiation signal

Question: does solarMj vary by day and seed, and is the forecast usable?

## Design intent

`lat.md/weather.md#Daily weather` states solar is dimmed by a cloud factor normalized through `CLOUD_FACTOR_MEAN`; `#Forecasts` wraps a skill-limited point forecast in p10/p50/p90 bands.

## What works (source-verified + runtime-probed)

- `weather.ts#dailyWeather` (`:319-404`) computes `solarMj` from clear-sky solar and a seeded cloud factor (`:355-364`); `DailyWeather.solarMj` is validated (`:402`, `:454`).
- **Runtime-probed:** season totals 5548.6 / 5614.7 / 5558.1 MJ for seeds 1/2/3 — solar is not a fixed sine.
- `forecastWeatherWithConfidence` (`:572-601`) adds a confidence interval; `get_weather_forecast` (`observe.ts:463-542`) accepts 1–7 days with the dispatcher seed and gates detailed bands behind `weather_premium` while returning a usable free point forecast.
- Settlement and observation both use `weatherForRunDay` (`:1586`), so published `solarMjToday` matches the metered basis.

## What is broken / missing for an AI agent

- `availableDays = min(days, 365 - clock.day)` (`observe.ts:492`) prevents any forecast spanning the year boundary.
- Forecast solar error is perturbed by the **temperature** noise draw (`weather.ts:560`), so its confidence band is correlated with temperature error rather than cloud error.

## How to fix

Allow horizon wrap into `yearIndex + 1`; add an independent solar-cloud noise stream with its own confidence sd.
