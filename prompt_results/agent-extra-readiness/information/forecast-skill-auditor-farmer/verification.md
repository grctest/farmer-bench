# Verification

## What was verified

- `ForecastVariable` includes `price` (`info-state.ts:128-133`) and `submit_forecast` accepts, validates, persists and scores it.
- `forecastCalibrationReport` scores both weather and price, with per-variable metrics and a mixed-unit flag.
- `ForecastInterval` carries p10/p50/p90 and variable identity, and `forecastWeatherWithConfidence` consumes it.

## Suspected seam check

The prompt suspected "`ForecastVariable` is weather-only, so price forecasts cannot be submitted or scored". **Not reproduced.** The current code has a price member and a working submission path. There are two same-named unions: the submission union (`info-state.ts`, includes price) and the weather-interval key union (`weather.ts:143`, weather only). The weather one does not block price submission.

## What was not verified

- No fixed-seed 365-day dispatcher probe was run (not authorized). Runtime is **not re-probed**.
- No test suite, check chain, model provider or lat CLI was run.

## rg queries used

```bash
rg -n "recordMarketClose|ForecastInterval|forecastWeatherWithConfidence|forecastInterval\b" src/farmbench
rg -n "submit_forecast|createForecastSubmission" src/farmbench
```

## Evidence summary

| Symbol | Class | Location |
|---|---|---|
| `ForecastInterval` | source-verified | `engine/weather.ts:136` |
| `forecastWeatherWithConfidence` | source-verified | `engine/weather.ts:641` |
| `ForecastVariable` | source-verified | `engine/info-state.ts:128` |
| `forecastCalibrationReport` | source-verified | `engine/marketing-plan.ts:465` |
| `submit_forecast` | source-verified | `tools/registry/info-economy.ts:1146` |
| `forecastIntervalCoverage` | source-verified | `engine/weather.ts:1753` |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked not re-probed.
