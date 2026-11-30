# Stage 3 — Forecast skill

**Verdict:** Fully functional. Submitted forecasts are scored against realised weather or replayed market closes with a published horizon and never mutate farm physics.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Forecast submission | `src/farmbench/tools/registry/info-economy.ts:1034` (`submit_forecast`) | source-verified | pass |
| Calibration readout | `info-economy.ts:1196` (`get_forecast_calibration`; MAE/RMSE/bias/Brier/coverage) | source-verified | pass |
| No physics mutation | `submit_forecast` description `:1039` | source-verified | pass |

## Complete trace

- **Exposed:** forecast tools registered once with variable/cargo validation.
- **Reachable:** price forecast needs a crop with a market price profile; horizon published.
- **Executed:** scoring compares to deterministic weather record / replayed market closes.
- **Effective:** the agent's skill is measured, not the farm's state.
- **Observable/recoverable:** calibration readout discloses skill; enabling tool for a new forecast.
- **Settled/durable:** forecast records persist; no hidden truth revealed.
- **Repeatable/economical:** repeat forecasts scored independently.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `record_marketing_plan` (coherence-only), `submit_forecast`, `publishedSensorNoiseMultiplier`, `settleStripTrialsNight`. Historical stage analysis above is retained.
