# Stage 7 - Release attempt under conflict

## Setup

Run `scripts/calibration-report.ts#buildCalibrationRelease` under a conflict:
registry report rejects (e.g. a low-confidence claim) while band acceptance
passes.

## Trace (source-verified)

1. `buildCalibrationRelease` computes `catalogGate` and `acceptanceGate`.
2. `ok = catalogGate.ok && ... && acceptanceGate.ok && ...`
   (calibration-report.ts:1351-1359).
3. `runCalibrationReport` prints the JSON and returns 1 when `!ok` and
   `--report-only` is absent (1442-1447).
4. In `RELEASE_COMMANDS` the `calibration-report` step runs without
   `--report-only` (release.ts:130-139), so a nonzero exit sets
   `blockedBy = 'calibration-report'`.

Result: the artifact fails closed; the weaker path does not win.

## But: what if the conflict is inverted downstream?

`--evidence-out` is written *before* the exit-code check
(calibration-report.ts:1387-1407). So an operator can obtain the V8 evidence
file even from a blocked calibration report (the step still fails, but the file
exists). If a later manual `farmbench publish --evidence` used that file, the
registry blockers would be invisible to V8; only the band `acceptanceGate`
object rides along, and `evaluateCalibration` does not read it.

## Verdict

The release workflow is fail-closed. The V8 gate alone is not.

## Determinism

`buildCalibrationRelease` is deterministic for fixed inputs except for
`calibrationReviewAsOf()` (wall clock) used by expiry checks, so the same
conflict can flip once a waiver expires.
