# Stage 3 - Forecast skill

Verdict: **Partially functional**.

Goal: a submitted forecast is scored against realised weather or price with a published horizon.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts`, order 84, phase `'*'`); readout `get_forecast_calibration` (84.5) | source-verified |
| Handler | `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:332`), validated by `isPriceForecastSubject` (`marketing-plan.ts:94`) for price subjects | source-verified |
| Persisted state | forecast submission records on the sensing/marketing seam; retention is bounded (`lat.md/marketing-channels.md#Marketing plans`) | source-verified (symbol) |
| Realisation | `forecastCalibrationReport` (`marketing-plan.ts:466`) scores only submissions whose target day has a recorded bounded market close (`recordMarketClose` per `lat.md/marketing-channels.md#Marketing plans`) | source-verified (symbol) |
| Horizon | target date must be future at submission; per-variable bounds validated (price needs crop subject, temperatures -80..70 C, etc.) | source-verified (doc) |
| Economic effect | none: the calibration report is a readout (MAE/RMSE/bias); no ledger, NAV or input-purchase path consumes it | source-verified (no consumer found) |
| Coverage readout | `forecastCalibrationReport` also projected by `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:152`) | source-verified |

## Gate results

- Exposed: pass.
- Reachable: pass - no state prerequisite.
- Executed: pass - submission persists; calibration recomputes against recorded closes.
- Effective: **partial** - the agent learns its own error, but nothing in the engine prices that error into a decision (F110-02).
- Observable: pass - pending forecasts are reported as pending, not guessed; mixed-unit aggregates are marked.
- Settled/durable: pass - records persist and are bounded.
- Repeatable: pass - a second season re-submits.

Finding: F110-02 (Medium).
