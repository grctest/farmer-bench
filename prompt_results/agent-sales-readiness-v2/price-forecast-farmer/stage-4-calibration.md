# Stage 4 - Calibration

Does `forecastCalibrationReport` score price accuracy, or only weather-only
outcomes?

**Verdict: Functional for scoring, with a silent-skip gap.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Price branch | resolves the realized close via the resolver | `src/farmbench/engine/marketing-plan.ts:480-488` |
| Weather branch | deterministic weather record | `src/farmbench/engine/marketing-plan.ts:489-504` |
| Metrics | MAE, RMSE, bias per submission and per variable; Brier for rain probability | `src/farmbench/engine/marketing-plan.ts:505-617` |
| Mixed units | flagged when more than one variable verifies | `src/farmbench/engine/marketing-plan.ts:615` |
| Interval coverage | all-variable coverage splits weather and price | `src/farmbench/engine/marketing-plan.ts:621-...` |
| Resolver | cached; recorded closes first, deterministic replay fallback opt-in | `src/farmbench/engine/marketing-plan.ts:126-152` |
| Live callers | submit result, calibration tool, value tool | `src/farmbench/tools/registry/info-economy.ts:1282-1315`, `:1343-1368`, `src/farmbench/tools/registry/info-value.ts:151-166` |

## Trace

Price submissions are scored exactly like weather ones: target day must have
passed, then the realized value is resolved from the recorded close history
supplied by the tool callers (`cachedPriceResolver(state.market?.closeHistory)`).
The aggregate is honest about mixed units. The weather-only figure remains as
`legacyIntervalCoverage`.

The gap: when the resolver returns `null` (no recorded close for that day),
the submission is silently skipped (`continue`, `:487`) and simply stays in
`pending` - the report never says "unverifiable". Because `pending` is the
residual count, an agent cannot tell "not yet due" from "will never verify".

## What works

- Price forecasts are scored against the real close, with per-variable
  metrics and interval coverage.

## What is broken

- Unverifiable price forecasts are indistinguishable from pending ones
  (PF-6).

## Fix

Count skipped submissions per reason (`not_due`, `no_close`) and expose them
in the report.

## Evidence class

source-verified.
