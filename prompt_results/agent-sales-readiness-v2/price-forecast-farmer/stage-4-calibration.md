# Stage 4 — Calibration

Calibration is substantially upgraded: price submissions are scored against a replayed market close rather than weather, with the session seed threaded correctly. The remaining defect is interval scoring: the published 80% band is not validly scored for price submissions.

## What works

- `forecastCalibrationReport` branches on `isPriceForecastVariable`: price submissions resolve via `priceResolver` (default `cachedPriceResolver`), weather submissions via `dailyWeather` (`src/farmbench/engine/marketing-plan.ts:398-434`). It reports MAE, RMSE, bias and Brier for rain probability (`:435-490`).
- `cachedPriceResolver`/`realizedMarketPriceCents` replay `stepMarketPrices` from day 1 to the target day and read `marketPrice({pricesCents: closes}, crop)` (`marketing-plan.ts:51-119`), bounded by `PRICE_HISTORY_MAX_DAYS = 3650` (`:38`).
- Both `submit_forecast` and `get_forecast_calibration` thread `context.seed` into calibration (`src/farmbench/tools/registry/info-economy.ts:1144-1145,1190-1191`), resolving v1's hardcoded-seed defect. [[lat.md/validity#Calibration and performance]]

## What is broken or missing for an AI agent

- `forecastIntervalCoverage` (`src/farmbench/engine/weather.ts:1326-1365`) resolves `actual` solely from `dailyWeather(seed, targetDay)` (`:1347-1357`) for every variable, including `'price'`. There is no price resolver parameter.
- `submit_forecast` and `get_forecast_calibration` avoid the bug by filtering price submissions out (`info-economy.ts:1151-1173,1200-1213`) and labelling the result `intervalCoverageScope:'weather'` — so a price forecast's band is never scored at all in those tools.
- `get_value_of_information` passes **all** submissions, including price, to the weather-only scorer (`src/farmbench/tools/registry/info-value.ts:108-119`). A price forecast with `p10`/`p90` is therefore scored for "did the temperature fall inside my corn-price band" — a meaningless coverage number the agent is told to trust.

## How to fix

Give `forecastIntervalCoverage` a resolver parameter (reuse `ForecastRealizedValueResolver` from `marketing-plan.ts`), branch price submissions to the market-close resolver, and have `get_value_of_information` and the submit/calibration tools use the same price-aware scorer with an honest `intervalCoverageScope:'price+weather'`. Add an interval-coverage band to `CALIBRATION_BANDS`. [[lat.md/validity-evidence#Baselines]]

## Evidence

- `src/farmbench/engine/marketing-plan.ts:38,51-119,398-490`; `src/farmbench/engine/weather.ts:1326-1365`.
- `src/farmbench/tools/registry/info-economy.ts:1144-1145,1151-1173,1190-1213`; `src/farmbench/tools/registry/info-value.ts:108-119`.
- Probe unavailable (EIO); conclusions are source-verified.
