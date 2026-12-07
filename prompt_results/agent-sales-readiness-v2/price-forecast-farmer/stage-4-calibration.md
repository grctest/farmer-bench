# Stage 4 - Calibration

Does `forecastCalibrationReport` score price accuracy, or only weather-only
outcomes?

**Verdict: Fully functional for price, with a caveat on unverifiable days.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Report | per-submission errors plus aggregates | `src/farmbench/engine/marketing-plan.ts:465-619` |
| Price branch | resolves realized close via resolver | `marketing-plan.ts:480-488` |
| Weather branch | `dailyWeather` record | `marketing-plan.ts:489-501` |
| Per-variable metrics | MAE/RMSE/bias/Brier | `marketing-plan.ts:522-572` |
| Mixed-unit flag | `mixedUnits` when >1 variable | `marketing-plan.ts:615` |
| Price resolver | recorded close history only by default | `marketing-plan.ts:126-151` |
| Unverifiable day | `continue` (silently pending) | `marketing-plan.ts:487` |

## Trace

For each submission whose target day has passed, a price forecast is scored
against `realizedMarketPriceCents` using the run's `closeHistory`; weather is
scored against the deterministic weather record. Aggregates are grouped by
variable, and the top-level aggregate mixes them with only a `mixedUnits` flag.

## What works

- Price forecasts are genuinely scored, not skipped, when a close is recorded.
- Per-variable metrics keep units separate.

## What is broken

- If the target day's close is absent from `closeHistory` (history is bounded by
  `MARKET_CLOSE_HISTORY_LIMIT`, `markets.ts:92`), the submission is silently
  treated as still pending forever - no error, no `unverifiable` bucket. This is
  PF-2.
- The top-level MAE/RMSE mixes cents with degrees/mm (PF-5); `mixedUnits` is
  only a flag.

## Fix

Surface an `unverifiable` count with reason `missing_close`, and when
`mixedUnits` is true return `null` for the top-level aggregates (or force
per-variable reads).

## Evidence class

source-verified.
