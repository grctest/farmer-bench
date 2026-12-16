# Stage 3 — Submission

**Question:** does `createForecastSubmission` accept a price forecast with an
interval and persist it with live callers?

## What the source shows

- `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` validates:
  non-empty id, target date not in the past, finite value, both-or-neither
  `p10`/`p90`, ordered interval containing the value, positive price interval
  floor, a crop subject for price, positive price value, and weather-specific
  ranges.
- `src/farmbench/tools/registry/info-economy.ts` `submit_forecast` builds the
  submission with id `FC-<year>-<day>-<n>`, appends it to
  `info.forecastSubmissions` capped by `FORECAST_SUBMISSION_LIMIT` (500), and
  also projects it into public `state.forecasts` via `toForecastRecordState`.
- The same handler immediately runs `forecastCalibrationReport` and interval
  coverage, returning them in the tool result.

## Verdict

**Works.** Persisted, bounded, validated and echoed. No gap.

## Evidence

Source-verified: `engine/marketing-plan.ts#createForecastSubmission`,
`tools/registry/info-economy.ts` (`submit_forecast`).
