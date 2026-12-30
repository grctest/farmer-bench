# Price-forecast farmer — agentic readiness audit

Audit of `prompts/sales-prompts/07-price-forecast-farmer.md` against the current
FarmBench tree and fixed-seed `--seed 1` dispatcher probes. Re-derived on
2026-12-28.

## Verdict

**Partial — the forecast submission and price-calibration loop is live, but
there is no forecast-driven sale.** A price forecast is accepted, persisted,
scored against the recorded evening close, and exposed through
`get_forecast_calibration` and `get_value_of_information`. No sale, contract,
ledger, receivable, NAV or buyer-standing path reads that forecast, so a
forecast-led farmer can measure its skill but cannot turn it into a different
executed sale price. The forecast is cosmetic for settlement.

## Evidence classes

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed in a `--seed 1` dispatcher session (`createRun` + `createSession` + `invokeTool`). |
| `source-verified` | File/symbol inspection and call-graph search over `src/farmbench`. |
| `probe-unavailable` | None for the core loop; the full-year paired NAV run was replaced by a paired same-day sale probe plus a call-graph proof because no settlement path reads forecasts. |

## Stage summary

| # | Stage | Result |
|---|---|---|
| 1 | [Orientation](01-orientation.md) | Tools are exposed, but the observation does not name `submit_forecast` and the sales `marketing` slice is pruned away at sale time. |
| 2 | [Forecast variables](02-forecast-variables.md) | `price` is in `ForecastVariable` and validated; price and weather variables are scored independently. |
| 3 | [Submission](03-submission.md) | `submit_forecast` persists price forecasts with intervals; 400-entry cap and id-collision edge defect. |
| 4 | [Calibration](04-calibration.md) | Price MAE/RMSE/bias and interval coverage are computed against the recorded close; `state.forecasts` rows are never resolved. |
| 5 | [Price path link](05-price-path-link.md) | Real. Evening close is recorded and matches the calibration `actual`. |
| 6 | [Forecast-driven sale](06-forecast-driven-sale.md) | **Missing.** No live path from a forecast to sale proceeds, timing settlement or any economic outcome. |
| 7 | [Caller-price rejection](07-caller-price-rejection.md) | Works. Sale prices and forecast `actual` values are engine-derived and caller overrides are rejected. |
| 8 | [Settlement and evidence](08-settlement-and-evidence.md) | No cash, receivable, NAV or buyer-standing effect exists for forecasts. |

## Files

- [verification.md](verification.md) — exact probe transcripts, commands and evidence classification.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes.

## Method

- Read the non-test `lat.md` design docs (`marketing-channels.md`,
  `information-programs.md`, `precision-agronomy.md`, `validity.md`,
  `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`).
- Traced every named helper to live callers and to the tool registry.
- Ran fixed-seed (`'1'`) dispatcher probes covering submission, calibration,
  closing prices, caller-price rejection and a paired forecast/no-forecast sale.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.
