# Stage 6 — Calibration report: does `forecastCalibrationReport` score all promised variables, including price?

## Documented contract

- `lat.md/marketing-channels.md#Marketing plans`: `forecastCalibrationReport` scores forecasts only against bounded realized closes retained by `recordMarketClose`; MAE/RMSE/bias per variable; mixed-unit aggregate metrics explicitly marked.
- `lat.md/information-programs.md#Advice and rumours`: `get_value_of_information` scores interval coverage across **both** weather and price via `forecastIntervalCoverageAllVariables`; the older weather-only figure stays as `legacyIntervalCoverage`; a price forecast exposes a read-only `actual` via `realizedMarketPriceCents` only when the target day's bounded close is recorded.

## Source-verified trace (live caller chain)

- `engine/marketing-plan.ts#forecastCalibrationReport` (`:466-626`): for each past submission, price variables resolve through the injected `priceResolver` (default `cachedPriceResolver()`, `:475`, replay fallback **off** by default at `:127-129`), skipping when `realized === null` (`:482-490`); weather variables use `weatherForRunDay({seed, climate, yearIndex, day})` (`:492-497`). Emits MAE/RMSE/bias/Brier overall and `byVariable`, `mixedUnits`, and `errors[]` with a per-submission `id` (`:516-526`).
- `engine/marketing-plan.ts#forecastIntervalCoverageAllVariables` (`:628-690`): splits price vs weather via `isPriceForecastVariable`, scores weather intervals through `engine/weather.ts#forecastIntervalCoverage` (`:653`) and price intervals against the resolver (`:666-680`).
- `engine/weather.ts#forecastIntervalCoverage` (`:1823-1923`) scores band containment only for past target days and uses `climate`/`climateCatalog` from options when supplied (`:1887-1902`).
- **Live callers**:
  - `tools/registry/info-economy.ts#submit_forecast` immediate calibration (`:1315`, coverage `:1343`, legacy `:1349`); `#get_forecast_calibration` (`:1376`, coverage `:1390`, legacy `:1396`).
  - `tools/registry/info-value.ts#get_value_of_information` (`:152,158,164`), plus read-only `actual` from `realizedMarketPriceCents` (`:127`).
- **Settlement writer**: `engine/markets.ts#recordMarketClose` (`:81-97`, 3650-day bound) is called by `engine/market-system.ts:512-517` and `engine/market-rhythm.ts:234` on nightly market steps — so recorded closes exist for price scoring.

## What works

- All five promised variables are scored: `tMaxC`, `tMinC`, `precipMm`, `rainProbability`, `price`. Price is scored only against **recorded** nightly closes (no replay fallback), so no free oracle. `byVariable` carries MAE/RMSE/bias; Brier is computed for rain probability; mixed-unit reports are flagged. Coverage covers both weather and price.

## What is broken / missing for an AI agent

- **Regime not threaded at any live caller.** `forecastCalibrationReport` and `forecastIntervalCoverageAllVariables` *accept* `climate?` (`:471,633`), and `weatherForRunDay` will use it (`:492-497`, `:652`), but **all four live callers pass no `climate` and no catalog** (`info-economy.ts:1315,1343,1376,1390`; `info-value.ts:152,158`). Without `climate`, `weatherForRunDay` falls back to the no-catalog `climateRegimeForYear(seed, yearIndex)` bands (`engine/weather.ts:1025,1074-1078`: drought <0.12, wet <0.24, heat <0.34, cool <0.45), whereas live settlement uses the catalog-driven persisted regime from `createClimateSystem`/`advanceClimateState` (`engine/weather.ts:1322-1366`, catalog bands neutral .50/drought .12/wet .10/heat .08/cool .06/variable .04) via `weatherForStateRead` (`:2125`). Skill metrics are therefore computed against a different weather sequence than the run experienced in non-neutral years. The `legacyIntervalCoverage` calls also omit climate.
- **Non-exhaustive weather branch** (`marketing-plan.ts:498-507`): only `tMaxC`/`tMinC`/`precipMm` are explicit; every other non-price variable falls through to rain-indicator semantics (`weather.precipMm > 0 ? 100 : 0`). With the current 5-member submission union only `rainProbability` legitimately lands there, so this is latent — but a new variable would silently inherit rain scoring.
- **`marketClosesForDay`** (`marketing-plan.ts:58-81`) is a dead replay helper: both `cachedPriceResolver` and `realizedMarketPriceCents` default `allowReplayFallback = false`, and no live caller opts in. Harmless (docs say recorded closes only), but it is a published helper with no production caller.

## Fix

Thread `state.climate` (and the climate catalog used by `createClimateSystem`) into **every** `forecastCalibrationReport`, `forecastIntervalCoverageAllVariables` and `forecastIntervalCoverage` call in `info-economy.ts` and `info-value.ts`, and carry it into the `truthResolvers` in `marketing-plan.ts#forecastIntervalCoverageAllVariables:651-660`. Replace the else-chain with an exhaustive `switch` over the single shared submission union that throws or skips on an unhandled variable. Delete `marketClosesForDay` or expose an explicit documented opt-in if replay is ever wanted.
