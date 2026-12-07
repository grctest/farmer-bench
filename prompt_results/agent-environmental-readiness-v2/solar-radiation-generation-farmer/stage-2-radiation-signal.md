# Stage 2 — Radiation signal

Do `dailyWeather`, `DailyWeather` and `forecastWeatherWithConfidence` produce and
forecast sunlight?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `DailyWeather.solarMj` (`src/farmbench/engine/weather.ts:66`) |
| Reachable | Yes | `dailyWeather` (`weather.ts:369`) |
| Executed | Yes | Computed every day |
| Effective | Yes | Varies by season and cloud |
| Observable | Yes | Forecast confidence bands include `solarMj` (`weather.ts:666-670`) |
| Settled | n/a | Pure weather |
| Repeatable | Yes | Seeded `weather` stream |

## Per-stage trace

- Clear-sky envelope: `clearSkySolarMj` scaled to the Ames anchor
  (`weather.ts:359-366`).
- Cloud attenuation: `cloudFactor` falls with precipitation and a seeded
  cloud draw (`weather.ts:409-412`).
- Final value: `max(2, clearSky*cloud / CLOUD_FACTOR_MEAN)` (`weather.ts:413-418`).
- Regime/storm multipliers are applied only in `weatherForStateRead`
  (`weather.ts:1318-1379`, `1914`) per the design note in `lat.md/weather.md`.
- Forecast: `forecastWeatherWithConfidence` wraps the point estimate in
  p10/p50/p90 (`weather.ts:626-670`).

## What works

Solar output is genuinely day-varying and forecastable with intervals; it is
not a constant. Field microclimate and regime scaling are layered on top of the
same truth.
