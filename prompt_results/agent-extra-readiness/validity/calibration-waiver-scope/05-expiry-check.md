# Stage 5 - Expiry check

Does an expired review stop keeping a band green?

## Trace

`deviationReviewFor` rejects a review when `review.expiresOn < asOf` (`src/farmbench/validity/calibration.ts:1602-1604`). `asOf` defaults to `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (`:1567,1581`), and `calibrationAcceptanceGate` defaults to the same constant (`:1412`). `calibrationEvidence` calls `deviationReviewFor` without an `asOf` at all (`:1660,1682,1689`), so it always uses the constant.

No production caller passes a real date: `buildCalibrationRelease` calls `calibrationAcceptanceGate(acceptanceResults)` and `calibrationEvidence(acceptanceResults, CALIBRATION_DEVIATION_REVIEWS)` (`scripts/calibration-report.ts:1310-1314`). Only tests pass explicit dates (`tests/unit/validity/recompute.test.ts:98-115`).

## What works

- When `asOf` is after `expiresOn`, the review is not returned and the band is blocked by `calibrationAcceptanceGate` (`:1435-1441`).
- The mechanism is unit-tested with explicit dates.

## What is broken or missing for an agent

1. **Expiry is frozen at 2026-11-14.** The environment date is 2026-12-12, already past the constant. A review expiring on, say, 2026-12-01 would still be accepted today because `asOf` is 2026-11-14. The five committed reviews expire 2027-12-31, so they are currently valid, but the check cannot notice when they lapse.
2. **String comparison.** `expiresOn < asOf` is lexicographic; a malformed date (`'2027-1-5'`, `'next year'`) is accepted or rejected unpredictably with no validation.
3. **Time zone/date source.** Using a fixed constant avoids nondeterminism in tests, but production should compare against the artifact date or current date deterministically.

## How to fix

- Pass an explicit `asOf` from the report's generation date (record it in the artifact) and from the current date in interactive runs; keep the constant as a test default only.
- Parse dates with a strict ISO `YYYY-MM-DD` validator and reject malformed `expiresOn` at registry validation time.

## Evidence class

Source-verified. Runtime not re-probed.
