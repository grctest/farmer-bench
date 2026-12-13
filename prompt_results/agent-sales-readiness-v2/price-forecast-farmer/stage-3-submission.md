# Stage 3 - Submission

Does `createForecastSubmission` accept a price forecast with an interval and
persist it with live callers?

**Verdict: Functional, with an id-uniqueness defect at the cap.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Validator | rejects past dates, non-finite values, unpaired/inverted/out-of-value intervals | `src/farmbench/engine/marketing-plan.ts:331-421` |
| Price rules | needs a crop subject and a positive cent amount; interval must be positive | `src/farmbench/engine/marketing-plan.ts:376-391` |
| Persistence | appends to `info.forecastSubmissions` and `state.forecasts` | `src/farmbench/tools/registry/info-economy.ts:1287-1302` |
| Ring size | `FORECAST_SUBMISSION_LIMIT` 500, `slice(-500)` | `src/farmbench/engine/marketing-plan.ts:40`, `src/farmbench/tools/registry/info-economy.ts:1273-1275`, `:1299` |
| Id | `FC-<year>-<day>-<length+1>` | `src/farmbench/tools/registry/info-economy.ts:1248` |
| Invariant | forecast ids must be unique | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:326-347` |

## Trace

`submit_forecast` builds the submission, appends it, trims to the 500-entry
ring, persists through `withInfo` and returns the submission plus the
calibration block. The price path is covered by
`tests/unit/tools/information-economy.test.ts:363-380` and
`tests/unit/w3-insurance.test.ts:50-125`.

The id is derived from the current array length. Once the ring is full
(length stays 500 after trimming), every new submission on the same day gets
`FC-y-d-501`, identical to the previous one; `assertForecasts` rejects
duplicate ids, so the next invariant check throws (PF-3).

`pending` in the result is `submissions.length`, i.e. the total, not the
pending count (PF-5).

## What works

- Price forecasts with intervals are validated and persisted through a live tool.
- Invalid values fail with a structured `VALIDATION_ERROR`.

## What is broken

- Id collision at the 500-entry cap (PF-3).
- Mislabeled `pending` (PF-5).

## Fix

Use a monotonic counter or a collision-checked suffix for the id; report
`verified.pending` (or rename the field to `submissions`).

## Evidence class

source-verified.
