# Verification - price-forecast farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- `ForecastVariable` includes `'price'` (`src/farmbench/engine/info-state.ts:128-133`),
  with a separate weather-only type in `src/farmbench/engine/weather.ts:143`.
- `createForecastSubmission` validates price value/subject/interval
  (`src/farmbench/engine/marketing-plan.ts:331-421`).
- `submit_forecast` persists submissions and trims to 500
  (`src/farmbench/tools/registry/info-economy.ts:1248`, `:1273-1301`).
- `forecastCalibrationResolver` scores price against recorded closes and
  silently skips unresolved days (`marketing-plan.ts:465-488`); `pending` is
  the residual (`:576-585`); `mixedUnits` at `:615`.
- `stepMarketPrices` is the evening close (`markets.ts:574-647`), recorded by
  `recordMarketClose` (`markets.ts:79-95`) from `market-system.ts:516-522`
  and `market-rhythm.ts:234-237`; `MARKET_CLOSE_HISTORY_LIMIT` is 3650
  (`markets.ts:36-37`).
- Sale price is independent of forecasts (`markets.ts:940-1000`); no writer of
  `resolvedYearIndex`/`realizedValue` exists in `src`.
- Forecast horizon alert compares day-of-year only
  (`src/farmbench/engine/observe-alerts.ts:3068-3082`).
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- Timing advantage or any economic effect at seed 1 over 365 days (needs the
  harness).

## Commands / queries used

- `grep -rn "ForecastVariable|createForecastSubmission|forecastCalibrationReport|stepMarketPrices" src`
- `grep -rn "closeHistory|resolvedYearIndex|realizedValue" src`
- Direct reads of `marketing-plan.ts`, `info-state.ts`, `info-economy.ts`,
  `info-value.ts`, `info-records.ts`, `markets.ts`, `market-system.ts`,
  `market-rhythm.ts`, `observe-alerts.ts`, `observe-views.ts`,
  `invariants-sensing-marketing-water.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
