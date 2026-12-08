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

## Enhancement pass

Re-verified against current source (read-only; no runtime probe):

- F08-01: `forecastCalibrationReport` still resolves weather with `dailyWeather(seed, targetDay)` (`src/farmbench/engine/marketing-plan.ts:490`), ignoring `targetYearIndex` and regime; `weatherForRunDay`/`weatherForStateRead` are the regime-aware live path (`src/farmbench/engine/weather.ts:1932-2025`). The three named call sites are still the only callers (`info-value.ts:138`; `info-economy.ts:1268`, `:1329`). Confirmed Medium.
- F08-02: `info-value.ts:150-154` still passes unfiltered submissions to `forecastIntervalCoverage`; the scorer's unknown-variable fallthrough is still the rain indicator (`weather.ts:1819-1827`). The two `info-economy` callers already filter price (`:1274-1276`, `:1335-1337`). Confirmed Medium.
- F08-03: corrected in scope. `ForecastSubmission.variable` is `ForecastVariable` = `tMaxC|tMinC|precipMm|rainProbability|price` (`info-state.ts:128-148`) and `submit_forecast` accepts only those (`info-economy.ts:240-265`, `:1161-1174`). `WeatherForecast.confidence` has 7 interval keys (`weather.ts:183-191`) but the four extra ones cannot be submitted, so no submitted interval silently vanishes. Residual Low interface mismatch only.
- F08-04: `cachedPriceResolver` still defaults replay fallback off (`marketing-plan.ts:126-151`); pending is still `all.length - errors.length` (`:576`). Confirmed Low; fix improved (replay close can differ from the recorded close because `recordMarketClose` stores live post-event prices, `market-system.ts:384-389`).
- NEW-01: `forecastIntervalCoverage` weather truth is still `dailyWeather(seed, targetDay)` (`weather.ts:1815`), and `forecastIntervalCoverageAllVariables` inherits it for weather submissions (`marketing-plan.ts:628-634`). Confirmed Medium.

What could not be re-verified: any actual season of submissions and scores, differentiation of good vs bad forecasts, and whether a recorded close ever diverges from the replay in a live run. No dispatcher probe is authorized and bash was not used.

Queries/reads used: `read src/farmbench/engine/marketing-plan.ts`; `read src/farmbench/engine/weather.ts` (forecast and coverage ranges); `read src/farmbench/engine/info-state.ts:80-199`; `read src/farmbench/tools/registry/info-economy.ts:240-279,1090-1363`; `read src/farmbench/tools/registry/info-value.ts:100-179`; `read src/farmbench/engine/markets.ts:50-94`; `read src/farmbench/engine/market-advice.ts`; `grep 'forecastCalibrationReport|legacyIntervalCoverage' src/farmbench`; `grep 'weatherForRunDay|weatherForStateRead|dailyWeather\\(' src/farmbench`; `grep 'recordMarketClose|marketClosesForDay|closeHistory' src/farmbench`; `grep 'MARKET_CLOSE_HISTORY_LIMIT' src/farmbench`.

Evidence-class summary: source-verified 5 findings (4 original, one of them corrected in scope, plus 1 new), committed-artifact 0, runtime-probed 0, historical 0. Runtime not re-probed.
