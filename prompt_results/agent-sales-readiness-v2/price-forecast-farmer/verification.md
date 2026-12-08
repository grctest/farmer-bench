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

## Enhancement pass

Re-verified all five findings against the current tree. No runtime probe (no dispatcher probe
authorized); the seed-42 setup is kept as historical context only.

Re-verified (source-verified):

- `ForecastVariable` still includes `price` (`info-state.ts:128-133`) and a second unrelated
  `ForecastVariable` exists in `weather.ts:143`.
- `createForecastSubmission` validation (`marketing-plan.ts:331-421`) and `submit_forecast`
  persistence (`info-economy.ts:1242-1289`).
- Calibration skip at `marketing-plan.ts:487`; `pending` = submissions - verified at `:576`;
  `mixedUnits` at `:615`.
- `MARKET_CLOSE_HISTORY_LIMIT = 3650` (`markets.ts:36`) applied at `:92`; daily close recorded at
  `market-system.ts:385`.
- Sale quote independent of forecasts (`markets.ts:763-815`).
- Forecast id built from array length (`info-economy.ts:1245`) and top-level `pending`
  (`:1293`) for the two new findings.

Could not verify: any economic effect of forecast accuracy over a 365-day run (needs the
harness).

Queries used: `grep` for `ForecastVariable|isPriceForecastVariable|createForecastSubmission|forecastCalibrationReport|cachedPriceResolver|FORECAST_SUBMISSION_LIMIT|mixedUnits`,
`MARKET_CLOSE_HISTORY_LIMIT`, `recordMarketClose`, `stepMarketPrices`,
`dailyWeather`; direct reads of `marketing-plan.ts`, `info-state.ts`, `info-economy.ts`,
`info-value.ts`, `markets.ts`, `market-system.ts`, `market-rhythm.ts`, `weather.ts`.

Enhancement dispositions: confirmed 4, corrected 1, invalidated 0, superseded 0, needs-runtime 0,
new 2. Evidence classes: source-verified 7, committed-artifact 0, runtime-probed 0,
historical 0.
