# Verification - price-forecast farmer

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days. Runtime **not re-probed**.

## Verified in source

- `ForecastVariable` includes `'price'` (`src/farmbench/engine/info-state.ts:128-133`).
- `createForecastSubmission` validates price value/subject/interval
  (`src/farmbench/engine/marketing-plan.ts:331-421`).
- `submit_forecast` persists submissions (`src/farmbench/tools/registry/info-economy.ts:1242-1289`).
- `forecastCalibrationReport` scores price against recorded closes
  (`marketing-plan.ts:480-488`), and silently skips unresolved days.
- `stepMarketPrices` is the evening close (`src/farmbench/engine/markets.ts:498-572`)
  and `recordMarketClose` has a caller in `market-system.ts:385`.
- The sale price is independent of forecasts (`markets.ts:763-814`).
- `get_value_of_information` reports all-variable coverage and a price `actual`
  (`src/farmbench/tools/registry/info-value.ts:104-155`).

## Could not verify

- Timing advantage or any economic effect at seed 42 over 365 days (needs the
  harness).

## Commands / queries used

- `rg "ForecastVariable|createForecastSubmission|forecastCalibrationReport|stepMarketPrices" src`
- `rg "closeHistory" src/farmbench/engine`
- Direct reads of `marketing-plan.ts`, `info-state.ts`, `info-economy.ts`,
  `info-value.ts`, `markets.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
