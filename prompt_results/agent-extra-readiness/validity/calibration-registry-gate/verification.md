# Verification

## What was verified

- Both calibration release paths exist: registry (`calibrationReleaseGate`/`buildCalibrationReport`) and band acceptance (`calibrationAcceptanceGate`).
- The release workflow runs `calibration:report` and then `validity:gates --baseline committed` before golden (`scripts/release.ts:129-157`), and `release-check.ts` enforces the baseline flag (`scripts/release-check.ts:84-99`).
- The combined release is a conjunction; neither path can publish while the other rejects inside `buildCalibrationRelease` (`scripts/calibration-report.ts:1351-1359`).
- Empty-input fail-open in both helpers, and the provisional/`acceptProvisional` inversion, were shown by source arithmetic.

## What was not verified

- No runtime execution (bash prohibited; audit brief forbids bun test, the check chain, a model provider and the lat CLI). All verdicts are `source-verified`; no `runtime-probed` claim.
- A concrete `--seed 1` dispatcher probe of the calibration release was not run. Calibration is catalog-level and seed-independent, so a season seed would not change the result.
- Whether the current band set is red at HEAD was not executed; `lat.md/validity.md:33-37` documents three open blockers (committed-artifact/design-doc evidence).

## Searches performed (rg-equivalent via grep tool)

- `calibrationReleaseGate|buildCalibrationReport|CalibrationClaim` over `src/farmbench` → callers are the script and tests.
- `buildCalibrationRelease|runCalibrationReport|calibration-report|calibrationAcceptanceGate` over the repo → release wiring and tests.
- `report.publishable|release.report` in `scripts/calibration-report.ts` → the report is printed; its `publishable` flag is not consumed.

## Evidence summary

- source-verified: 7 findings (CAL-01..07).
- committed-artifact: 0.
- runtime-probed: 0.
- historical: 0.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (audit brief). Committed baseline artifact is seed 1. Runtime: **not re-probed**.
