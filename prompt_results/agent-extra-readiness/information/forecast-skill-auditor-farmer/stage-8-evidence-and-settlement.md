# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year show forecast skill actually scored?

- Stage gate: Repeatable/economical + Observable
- Verdict: Not verifiable

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Scoring is deterministic from seed + recorded closes | Pass | `marketing-plan.ts:465-618`, `weather.ts:1753-1840` |
| Price scoring needs a recorded close | Pass | `marketing-plan.ts:480-488`; closes recorded nightly (`market-rhythm.ts:110`) |
| A season was run and scored | **Not run** | no dispatcher probe authorized; runtime not re-probed |
| Skill differentiated good from bad forecasts in a season | **Not observed** | requires runtime |

## Trace

- Tool/schema: `submit_forecast`, `get_forecast_calibration`.
- Registration/availability: order 84 / 84.5.
- Handler: `forecastCalibrationReport`.
- Engine mutation: submissions only.
- Scheduler/Night caller: market close.
- Persisted state/invariants: `forecastSubmissions`, `market.closeHistory`.
- Observation/alert: calibration block.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/marketing-plan.ts:465`
- Evidence class: source-verified for determinism; runtime unavailable

## What works

Given the same seed, submissions and recorded closes, the report is reproducible, so a committed artifact could prove skill.

## What is broken or missing for an AI agent

No committed artifact shows a season of scored forecasts. That is an evidence gap; combined with [F08-01](findings-and-fixes.md#f08-01) it means skill could be mis-scored even when run.

## How to verify later

With authorization, run seed 42 for 365 days, submit one weather and one price forecast per week, and compare `get_forecast_calibration` MAE for a deliberately good versus deliberately bad forecast. Not run here.
