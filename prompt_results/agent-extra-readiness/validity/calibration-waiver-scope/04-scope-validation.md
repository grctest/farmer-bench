# Stage 4 - Scope validation

Does the lookup check the review's range and sourceVersion against the band?

## Range

`deviationReviewFor` (`src/farmbench/validity/calibration.ts:1591-1601`) rejects a review when `result.observed` is outside `[observedMin, observedMax]`, and rejects a null observation whenever either bound is defined. This is a real scope check: an out-of-range review cannot keep the band green.

Limits:

- Both bounds are optional (`CalibrationDeviationReview`, `:1473-1490`). If a review omits them, any observed value matches.
- The bounds are compared to the raw `observed`, while `withinBand` already includes the tolerance. That is consistent: only genuinely out-of-band values reach the review path.
- Nothing validates `observedMin <= observedMax` or that the range is numeric.

## sourceVersion

`deviationReviewFor` (`:1586-1590`) accepts a review only when its `sourceVersion` equals the module constant `CALIBRATION_REVIEW_SOURCE_VERSION = 'packet-v1'` (`:1569`). The band carries no source version, and `SourceRecord` has an `edition` field (`src/farmbench/catalog/source-register.ts:34-35`) that is never consulted. Therefore a review signed against `packet-v1` still applies after the band's source is updated to `packet-v2`; the "wrong-sourceVersion" check only catches a review whose own string differs from the global constant.

## What works

- Range enforcement and the global version guard are implemented and exercised by unit tests (`tests/unit/validity/recompute.test.ts:98-115`).

## What is broken or missing for an agent

1. Optional scope fields turn a scoped waiver into an unbounded one by omission.
2. Source version is global, not per band/source edition.
3. No structural validation of review records (unlike `assertCalibrationBlockerRegistry`, `:336-385`).

## How to fix

- Bind `sourceVersion` to the band's `SourceRecord.edition` (fail closed when the edition is null or differs).
- Make `observedMin`/`observedMax`/`expiresOn` required for an `accept` decision, or reject absent scope.
- Add a review-registry validator.

## Evidence class

Source-verified. Runtime not re-probed.
