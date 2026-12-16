# Stage 1 — Orientation

**Question:** can the agent see the forecast submission tools and any published
intervals before planning a sale?

## What the source shows

- `src/farmbench/tools/registry/info-economy.ts` registers `submit_forecast`
  (order 83) and `get_forecast_calibration` (order 84.5), both reachable in
  every phase.
- `submit_forecast` takes `variable`, `targetDay`/`targetYearIndex`, `value`,
  optional `p10`/`p90` and, for price, a crop subject.
- `get_forecast_calibration` returns the calibration report with per-variable
  MAE/RMSE/bias/Brier and interval coverage; `get_info_value`
  (`tools/registry/info-value.ts`) also surfaces forecast skill and, for the
  latest price forecast, the realized price when the target close exists.
- The market close itself is available through `get_market_prices`
  (`tools/registry/observe.ts#observeToolEntries`).

## Verdict

**Works.** Submission and scoring are exposed; the predicted close is readable.
No gap.

## Evidence

Source-verified: `tools/registry/info-economy.ts` (`submit_forecast`,
`get_forecast_calibration`), `tools/registry/info-value.ts`.
