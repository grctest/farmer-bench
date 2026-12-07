# Stage 1 - Orientation

Does the agent see the calibration bands, their ranges and the deviation-review rules?

## What the loop expects

`lat.md/validity.md#Calibration and performance` should describe bands, acceptance and scoped waivers.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `CALIBRATION_BANDS` (`src/farmbench/validity/calibration.ts:397`), `CalibrationDeviationReview` (`1473-1489`), `deviationReviewFor` (`1578`). |
| Reachable | Pass | Exported from the validity module; docs at `lat.md/validity.md:25`. |
| Executed | Pass | Read in this audit. |
| Effective | Pass | Band min/max/tolerance and review scope fields are visible in the types. |
| Observable/recoverable | Pass | `CalibrationAcceptanceGate` carries `status`, `reason`, `blockers` (`calibration.ts:387-394`). |
| Settled/durable | Pass | Static contract. |
| Repeatable/economical | Pass | No runtime. |

## Per-stage trace

- Tool/schema: calibration report JSON (`scripts/calibration-report.ts:1408-1441`).
- Registration/availability: `src/farmbench/validity/calibration.ts`.
- Handler: `calibrationAcceptanceGate`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: evidence artifact via `--evidence-out` (`calibration-report.ts:1387-1407`).
- Observation/alert: acceptance gate status.
- Ledger/NAV: not applicable.

## Verdict

Fully functional. The review scope metadata (`sourceVersion`, `observedMin`, `observedMax`, `expiresOn`) is documented and typed.
