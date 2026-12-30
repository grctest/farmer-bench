# 04 — Forecast calibration

## Source verification

`src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (line 466)
branches per submission:

- **Price** (`isPriceForecastVariable`): calls the supplied
  `ForecastRealizedValueResolver` — live callers pass
  `cachedPriceResolver(state.market?.closeHistory)` — and skips the row while
  the target day has no recorded close.
- **Weather**: resolves `weatherForRunDay` truth for the target year/day and
  computes MAE/RMSE/bias; `rainProbability` also scores a Brier term.

The result carries per-variable `byVariable` metrics, an overall mixed-unit
summary with `mixedUnits: true`, and an `errors` list with `actual`. Interval
coverage is scored by
`forecastIntervalCoverageAllVariables` (`marketing-plan.ts:628`), which
separates weather and price submissions and reads the same price resolver.

Live callers:

- `submit_forecast` (`info-economy.ts:1396`) — immediate calibration echo.
- `get_forecast_calibration` (`info-economy.ts:1457`) — the dedicated read.
- `get_value_of_information` (`info-value.ts:166`) — portfolio calibration plus
  a single realized price `actual` via `realizedMarketPriceCents`.

## Runtime probe (`--seed 1`)

Submitted `price` 520 (p10 480, p90 560) for corn target day 10 on day 1, then
advanced to day 11 morning.

- Recorded close for day 10 corn: **472** (`state.market.closeHistory`).
- `get_forecast_calibration`:

```json
{
  "verified": 1,
  "pending": 0,
  "byVariable": {
    "price": {
      "verified": 1,
      "meanAbsoluteError": 48,
      "rootMeanSquaredError": 48,
      "bias": 48,
      "brierScore": null
    }
  },
  "intervalCoverage": {
    "submissions": 1,
    "verifiedIntervals": 1,
    "insideCount": 0,
    "coverage": 0
  },
  "errors": [
    {
      "id": "FC-0-1-1",
      "variable": "price",
      "targetYearIndex": 0,
      "targetDay": 10,
      "forecast": 520,
      "actual": 472,
      "absoluteError": 48,
      "squaredError": 2304,
      "brierScore": null
    }
  ]
}
```

`get_value_of_information` returned `actual: 472`, `verified: 1`. The same
behaviour reproduced on day 3 with close **461** and MAE **59**.

## Defects in calibration

1. **`state.forecasts` rows are never resolved.** No system or tool writes
   `resolvedYearIndex`, `resolvedDay`, `realizedValue` or `error`; the only
   writer of `state.forecasts` is `submit_forecast`. Consequently:
   - `observation.v6.forecast.resolvedCount` is always `0` and `spreadPct`
     always `0` (verified on seed 1 on day 4 after the day-3 target passed);
   - `sales.marketing.forecasts[*].resolved` is always `false` and `error` null;
   - the forecast-horizon alert in
     `src/farmbench/engine/observe-alerts.ts` (~lines 3700–3727) fires forever
     after the horizon because the skip condition
     (`resolvedYearIndex !== undefined || resolvedDay !== undefined`) never
     becomes true;
   - `resolvedForecastOutcomes` (`observe-alerts.ts:3822`) is dead (always `[]`).
2. **`includeErrors` is unreachable.** `get_forecast_calibration` reads
   `input['includeErrors']` (`info-economy.ts:1453`), but the provider schema
   for a read tool is narrowed by `readToolArgKeys`
   (`src/farmbench/tools/registry.ts:352`) which drops `includeErrors`. A
   dispatcher call with `{ includeErrors: true }` returns `VALIDATION_ERROR`
   ("must NOT have additional properties"); without it, only the first 10
   errors are visible (`report.errors.slice(0, 10)`).

## Fixes

- Add a bounded nightly resolution pass (e.g. in the market regime system) that
  writes `resolvedYearIndex`, `resolvedDay`, `realizedValue` and `error` on
  `state.forecasts` using the recorded close / weather truth, so alerts clear
  and observation rows report real outcomes. The existing invariant already
  accepts resolved rows.
- Add `includeErrors` to the read-tool arg surface (e.g. an explicit schema or
  allowlist entry) and cap the returned list to a bounded size.
