# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that waivers respect scope, or is the review advisory?

## What the loop expects

A seed-42 standard diversified farm, 365 days, should produce calibration observations, band dispositions and an acceptance verdict.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `calibration:report --evidence-out` writes the V8 artifact (`scripts/calibration-report.ts:1387-1407`). |
| Reachable | Pass | Wired in `package.json` and the release workflow (`scripts/release.ts:129-139`). |
| Executed | Not verified | No runtime probe authorized; no season run. |
| Effective | Partial | The script path is effective; the publication path trusts booleans. |
| Observable/recoverable | Pass | Acceptance gate and blockers are printed and persisted. |
| Settled/durable | Pass | Artifact written. |
| Repeatable/economical | Not verified | Season cost not measured. |

## Per-stage trace

- Tool/schema: calibration evidence JSON.
- Registration/availability: `calibration:report`.
- Handler: `buildCalibrationRelease`.
- Engine mutation: none.
- Scheduler/Night caller: observations sourced from lifecycle runs.
- Persisted state/invariants: `dist/calibration-evidence.json`.
- Observation/alert: acceptance status.
- Ledger/NAV: not applicable.

## Verdict

Not verifiable for the season. Source-verified: the review is not merely advisory in the script path (exit code), but V8 in the publication path is advisory with respect to review scope.
