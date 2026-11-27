# Stage 2 — Radiation signal

Question: does solarMj vary by day and seed, and is the forecast usable?

## Design intent

`lat.md/weather.md#Daily weather` states solar is dimmed by a cloud factor normalized through `CLOUD_FACTOR_MEAN`; `#Forecasts` states `forecastWeatherWithConfidence` wraps a skill-limited point forecast in p10/p50/p90 bands.

## What works (source-verified + runtime-probed)

- `src/farmbench/engine/weather.ts#dailyWeather` (`:319-404`) computes `solarMj = round((clearSkySolarMj(day) * cloudFactor) / CLOUD_FACTOR_MEAN * 10)/10` (`:355-364`), with `cloudFactor` depending on precipitation and a separate seeded `solar-cloud` draw (`:355-358`). `DailyWeather.solarMj` is declared at `:62` and validated by `validateDailyWeather` (`:402`, `:454`).
- **Runtime-probed:** season totals from `dailyWeather(seed, day)` were 5548.6 / 5614.7 / 5558.1 MJ for seeds 1/2/3 — solar is not a fixed sine.
- `src/farmbench/engine/weather.ts#forecastWeather` (`:499-569`) enforces `1 <= targetDay <= 365`, `0 <= horizonDays <= 7`, `issuedDay === targetDay - horizonDays`, reads seeded truth and perturbs solar by `tNoise * 0.3` (`:560`). `forecastWeatherWithConfidence` (`:572-601`) adds a `confidence.solarMj` interval.
- `get_weather_forecast` (`tools/registry/observe.ts:463-542`) accepts 1–7 days, uses the dispatcher seed (`:484-491`) and gates detailed central-80% bands behind a `weather_premium` subscription while still returning a usable free point forecast. The fallback schema's `seed` key (`input-schema-fallbacks.json:tools.get_weather_forecast`) is ignored by the handler, so a caller cannot forge the forecast seed.
- Settlement and observation both use `weatherForRunDay` (`weather.ts:1586-1623`; `observe-views.ts:2365-2374`), so the published `solarMjToday` matches the metered basis under a climate regime.

## What is broken / missing for an AI agent

- The tool returns `availableDays = min(days, 365 - clock.day)` (`observe.ts:492`), so no forecast spans a year boundary even though the phase clock does; a day-360 agent cannot preview next year's radiation.
- `forecastWeatherWithConfidence` perturbs solar using the **temperature** noise draw (`weather.ts:560`, `tNoise * 0.3`), not an independent solar/cloud noise draw; the confidence band is therefore correlated with temperature error rather than cloud forecast error.

## How to fix

- Allow horizon wrap into `yearIndex + 1` using the same seed-coordinate convention as `advanceWorkWindowNight`.
- Add an independent `solar-cloud` noise stream for forecast solar and give it its own confidence sd.
