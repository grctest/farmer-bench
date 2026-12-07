# Stage 2 - Band evaluation

From a fixed-seed run, are all calibration bands actually evaluated against observed values?

## What the loop expects

`evaluateCalibrationBands(CALIBRATION_BANDS, observations)` should evaluate every band, marking missing, mismatched, in-band and out-of-band explicitly.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `evaluateCalibrationBands` (`calibration.ts:1357-1363`), `evaluateCalibrationBand` (`1291-1354`). |
| Reachable | Pass | Called by `scripts/calibration-report.ts:1306-1309`. |
| Executed | Pass | Maps every band over the observation map (`calibration.ts:1361-1362`). |
| Effective | Pass | Missing observation, unit mismatch, non-finite value and out-of-band all get distinct dispositions (`1307-1353`). |
| Observable/recoverable | Pass | `summarizeCalibrationBands` counts by disposition and domain (`1366-1403`). |
| Settled/durable | Pass | Results are written into the report and V8 evidence. |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `CalibrationBandResult`.
- Registration/availability: `calibration.ts`.
- Handler: `scripts/calibration-report.ts#buildCalibrationRelease`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: report JSON.
- Observation/alert: per-band disposition.
- Ledger/NAV: not applicable.

## Verdict

Fully functional for the bands that have observations. Live caller: `buildCalibrationRelease` (`scripts/calibration-report.ts:1306`), not the publication gate (see F-04-04).
