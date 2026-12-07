# Stage 7 - Acceptance gate

Trace the aggregate acceptance decision. Is any improperly waived band rejected?

## What the loop expects

The aggregate gate should reject a band that is out of range without a valid scoped review, and the publication decision should consume it.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `calibrationAcceptanceGate` (`calibration.ts:1409`), `CalibrationAcceptanceGate` (`387-394`). |
| Reachable | Pass | Called by `scripts/calibration-report.ts:1310`; V8 is a separate consumer of precomputed metrics. |
| Executed | Pass | `buildCalibrationRelease` runs it; `runCalibrationReport` returns 1 when `!release.ok` (`calibration-report.ts:1351-1359`, `1442-1447`). |
| Effective | Partial | In the script path, yes. In the publication path, no: `evaluateCalibration` only filters `!withinBand && waived !== true` (`gates.ts:906-927`), trusting the artifact's `waived` boolean. `evaluatePublicationGate` never calls `calibrationAcceptanceGate` or `deviationReviewFor`. |
| Observable/recoverable | Pass | `status`, `reason`, `blockers`. |
| Settled/durable | Pass | Written into `dist/calibration-evidence.json` (`calibration-report.ts:1387-1407`). |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `CalibrationAcceptanceGate` / V8 evidence.
- Registration/availability: `calibration.ts`, `gates.ts`.
- Handler: `calibrationAcceptanceGate` (script) and `evaluateCalibration` (publish).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: evidence JSON.
- Observation/alert: blockers / V8 gate result.
- Ledger/NAV: not applicable.

## Verdict

Partially functional. The script's aggregate gate is real, but the publication gate does not consult it, so a crafted `--evidence` file can pass V8 with a bogus waiver (F-04-01).
