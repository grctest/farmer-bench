# Stage 4 - Scope validation

## Does the lookup check the review's range and sourceVersion against the band?

**Yes (source-verified).**

- Range: `result.observed` must be a number inside the inclusive
  `[observedMin, observedMax]` (calibration.ts:1616-1624). A review with no
  range is never a waiver.
- Source version: `review.sourceVersion` must equal
  `CALIBRATION_REVIEW_SOURCE_VERSION = 'packet-v1'` (calibration.ts:1613).
- Source identity: `review.sourceId` must equal the band's `sourceId`
  (calibration.ts:1612).

## What is not checked

- The review's `issue`/`owner` are not validated against any registry (unlike
  `CALIBRATION_ACCEPTANCE_BLOCKERS`, which `assertCalibrationBlockerRegistry`
  validates by kind/owner/duplicate).
- The review's `decision` is not part of scope; a `reject` review still
  "covers" the band and only the caller's check decides.
- Range bounds are not checked against the band itself: a review could span
  the whole number line and still be "scoped". No assertion ties
  `observedMin/Max` to `[band.min - tol, band.max + tol]`.
- Duplicate reviews for one band are allowed; only the first is consulted.
