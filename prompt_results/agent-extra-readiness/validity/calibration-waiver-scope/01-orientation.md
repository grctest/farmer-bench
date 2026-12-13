# Stage 1 - Orientation

Does the agent see the bands, their ranges and the deviation-review rules?

## Intended contract

`lat.md/validity.md#Calibration and performance`: `evaluateCalibrationBands` compares modeled values with `CALIBRATION_BANDS` tolerances and `calibrationAcceptanceGate` turns band dispositions into a publish decision; "fail-closed deviation waivers are scoped and expire through `CALIBRATION_DEVIATION_REVIEWS` and `deviationReviewFor`". `lat.md/validity.md:37` adds the acceptance-blocker registry.

## What works

- 68 bands are declared with id, sourceId, domain, unit, min/max, tolerancePct, testId, confidence and basis (`src/farmbench/validity/calibration.ts:397-1230`).
- `assertCalibrationBands` (`:1258-1289`) validates each band, rejects duplicates and requires at least one band in every required domain.
- The public docs describe the band/waiver model, and the calibration report JSON prints every band result, the acceptance gate, the deviation reviews and the blockers (`scripts/calibration-report.ts:1410-1445`).

## What is broken or missing for an agent

1. **No in-game visibility.** The observation built by `buildObservation` (`src/farmbench/engine/observe.ts:3336`) has no calibration bands, waiver status or acceptance state; an agent playing the season cannot see any of this. It is operator-side evidence only.
2. **No public API or CLI.** The `ops-validity` barrel exports only the blocker registry and reconciliation (`src/farmbench/public/ops-validity.ts:17-27`); `CALIBRATION_BANDS`, `evaluateCalibrationBands`, `calibrationAcceptanceGate`, `deviationReviewFor` and `calibrationEvidence` are not exported there, and `farmbench` has no calibration command (`src/farmbench/cli.ts:20-67`). The only entry point is `bun run calibration:report`.
3. **Review rules are prose, not a schema an agent can read.** `CalibrationDeviationReview` is exported from the module but not documented in the public API, and there is no validator for review records (unlike `assertCalibrationBlockerRegistry`).

## How to fix

- Export the band/review/gate functions (or a read-only `calibrationStatus()` accessor) through `ops-validity`.
- Add `farmbench calibration report|check` as a CLI command.
- Add `assertCalibrationDeviationReviews` mirroring the blocker-registry validator.

## Evidence class

Source-verified. Runtime not re-probed.
