# Stage 3 - Deviation lookup

Trace how a deviation review is found for an out-of-range band.

## Trace

`deviationReviewFor(result, reviews = CALIBRATION_DEVIATION_REVIEWS, asOf = CALIBRATION_REVIEW_AS_OF)` (`src/farmbench/validity/calibration.ts:1578-1616`) returns the first review where:

1. `review.bandId === result.id`
2. `review.sourceId === result.sourceId`
3. if `review.sourceVersion` is defined, it equals `CALIBRATION_REVIEW_SOURCE_VERSION`
4. if `review.observedMin` is defined, `result.observed !== null && result.observed >= observedMin`
5. if `review.observedMax` is defined, `result.observed !== null && result.observed <= observedMax`
6. if `review.expiresOn` is defined, `review.expiresOn >= asOf`

Callers: `calibrationAcceptanceGate` (`:1409-1470`, checks `?.decision !== 'accept'`), `calibrationEvidence` (`:1641-1700`, sets `waived` from an accept decision). `buildCalibrationRelease` invokes both (`scripts/calibration-report.ts:1310-1314`).

## What works

- Matching requires both the band id and the source id, so a review cannot waive a different band that happens to share an id shape.
- Reject decisions are returned but treated as not-waived by both callers.
- The five committed reviews all reference real bands and matching source ids (68 bands, 5 reviews, no duplicate band ids).

## What is broken or missing for an agent

1. All six scope conditions except band/source id are optional (stage 4), so a review can be unbounded.
2. `asOf` defaults to a constant, so the expiry condition is only as good as that constant (stage 5).
3. Lookup returns the first match; overlapping reviews with different decisions silently resolve by array order.
4. There is no validation that a review's band/source pair exists, that `observedMin <= observedMax`, or that dates are well-formed.

## How to fix

- Validate the review registry at startup (`assertCalibrationDeviationReviews`).
- Reject overlapping reviews for the same band/source.
- Require explicit range and expiry, or treat absence as "no waiver" rather than "unbounded waiver".

## Evidence class

Source-verified. Runtime not re-probed.
