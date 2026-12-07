# Stage 3 - Submission

Does `createForecastSubmission` accept a price forecast with an interval and
persist it with live callers?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Factory | validates date, value, interval, subject | `src/farmbench/engine/marketing-plan.ts:331-421` |
| Past target | rejected | `marketing-plan.ts:354-358` |
| Interval | both p10/p90, ordered, value inside | `marketing-plan.ts:362-375` |
| Price interval | must be positive | `marketing-plan.ts:376-378` |
| Price subject | required non-empty, value > 0 | `marketing-plan.ts:380-390` |
| Live caller | `submit_forecast` | `src/farmbench/tools/registry/info-economy.ts:1242-1265` |
| Persistence | `info.forecastSubmissions` and `state.forecasts` | `info-economy.ts:1262-1289` |
| Bounded | `FORECAST_SUBMISSION_LIMIT` | `marketing-plan.ts:41`, `info-economy.ts:1265` |

## Trace

`submit_forecast` resolves the variable, validates the subject against the run
market, builds the submission, appends it to the info-network submissions and a
projected `ForecastRecordState`, and returns the updated calibration.

## What works

- A price forecast with an interval is accepted and persisted.
- Invalid intervals, past dates and non-market subjects are rejected before
  state changes.

## What is missing

- No dedupe or cost: identical submissions can be appended repeatedly up to the
  limit (see PF-4).

## Fix

Deduplicate identical `(variable, subjectId, targetDay)` submissions or replace
the previous one.

## Evidence class

source-verified.
