# Price-forecast farmer - agent sales readiness audit

Lens: documented price forecasts with intervals and forecast-driven selling
versus weather-only forecast variables. Fixed evidence setup: seed 42, current
ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime
**not re-probed**.

## Overall verdict

**Partially functional -> Partially functional** (headline unchanged; the five original
findings were re-verified and two new Low defects added).

## Enhancement pass

Re-verified every finding against current source (no runtime probe; seed 42 setup kept as
historical context). Counts: **confirmed 4 / corrected 1 / invalidated 0 / new 2**. `PF-2` was
corrected from Medium to Low: `MARKET_CLOSE_HISTORY_LIMIT` is 3650 days
(`src/farmbench/engine/markets.ts:36`), so a within-year forecast cannot fall out of the history;
the residual defect is the silent `pending` bucket when no close exists. New: `NEW-01`
(duplicate forecast ids once the 500-entry ring is full), `NEW-02` (`submit_forecast` reports
`pending` as the total submission count). See `findings-and-fixes.md`.

- Technical result: the forecast subsystem is real and now covers price. The
  prompt's named suspect seam ("ForecastVariable is weather-only") is stale -
  the union includes `'price'` (`src/farmbench/engine/info-state.ts:128-133`).
  `submit_forecast` validates and persists price forecasts with intervals, and
  `forecastCalibrationReport` scores them against recorded evening closes.
- Economic result: forecasts are advisory. Nothing binds a forecast to a sale
  price, a fee, or a reward; accurate forecasting has no settlement effect beyond
  the agent's own timing decision. Verification also silently skips target days
  whose close was not recorded, leaving submissions pending indefinitely.

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-forecast-variables.md](stage-2-forecast-variables.md)
- [stage-3-submission.md](stage-3-submission.md)
- [stage-4-calibration.md](stage-4-calibration.md)
- [stage-5-price-path-link.md](stage-5-price-path-link.md)
- [stage-6-forecast-driven-sale.md](stage-6-forecast-driven-sale.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
