# Stage 6: Calibration report

Does `forecastCalibrationReport` score all promised variables, not just weather?

- Stage gate: Effective + Observable
- Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Scores weather variables | Pass | `marketing-plan.ts:489-501` |
| Scores price variables | Pass | `marketing-plan.ts:480-488` |
| Per-variable MAE/RMSE/bias | Pass | `marketing-plan.ts:526-572` |
| Brier score for rain probability | Pass | `marketing-plan.ts:505-508`, aggregate `:605-614` |
| Mixed-unit aggregate flagged | Pass | `marketing-plan.ts:615` `mixedUnits` |
| Weather truth matches the live weather path | **Fail** | `marketing-plan.ts:490` calls `dailyWeather(seed, targetDay)` ignoring `targetYearIndex` and the climate regime |
| Legacy coverage excludes price | **Fail** | `info-value.ts:150-154` passes all submissions to the weather-only `forecastIntervalCoverage` |

## Trace

- Tool/schema: `get_forecast_calibration`, `get_value_of_information`.
- Registration/availability: order 84.5 / 85.5.
- Handler: `forecastCalibrationReport` (`marketing-plan.ts:465`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `forecastSubmissions` and `market.closeHistory`.
- Observation/alert: calibration block.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/marketing-plan.ts:465`
- Evidence class: source-verified

## What works

Both weather and price variables are scored, with per-variable metrics and an explicit mixed-unit marker. Price uses the recorded close resolver passed by the tool.

## What is broken or missing for an AI agent

Weather forecasts are scored against a regime-free, year-agnostic `dailyWeather`, while the agent observed regime-applied weather. A forecast can therefore look skilled (or unskilled) because it is judged against a different series than the one that occurred. And the legacy coverage number in the portfolio read mixes price intervals into a weather-only scorer that treats an unknown variable as a rain indicator. See [F08-01](findings-and-fixes.md#f08-01) and [F08-02](findings-and-fixes.md#f08-02).

## How to fix

Thread the run clock and climate into `forecastCalibrationReport`, resolve weather through `weatherForRunDay`, and filter price submissions out of the legacy coverage call.
