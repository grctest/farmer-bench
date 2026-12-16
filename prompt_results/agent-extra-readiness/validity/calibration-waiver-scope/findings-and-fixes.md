# Findings and fixes - calibration waiver scope

## High

### H1. V8 trusts a `waived` boolean instead of re-checking review scope

- Where: `src/farmbench/validity/evidence.ts#parseCalibrationEvidence`
  (evidence.ts:588-592) and `src/farmbench/validity/gates.ts#evaluateCalibration`
  (gates.ts:981-1002). `deviationReviewFor` is not called anywhere on the
  publication path.
- Effect: an expired, wrong-range or wrong-sourceVersion waiver in a
  hand-authored evidence file still passes V8.
- Fix: carry `CALIBRATION_DEVIATION_REVIEWS` (or a review id list) into
  `ValidityEvidence.v8` and, in `evaluateCalibration`, accept a waived metric
  only when `deviationReviewFor({id, observed, sourceId}, reviews, asOf)?.decision
  === 'accept'` - the gate must not trust the boolean.

## Medium

### M1. `asOf` is caller-controlled, so expiry is defeatable

- Where: `calibrationAcceptanceGate` / `calibrationEvidence` /
  `deviationReviewFor` third parameter (calibration.ts:1416-1419, 1604-1607).
- Fix: default to `CALIBRATION_REVIEW_AS_OF` for reproducible runs, or reject
  any `asOf` earlier than the artifact's recorded date; compare parsed dates,
  not strings.

### M2. Reviews are not validated

- Where: `CALIBRATION_DEVIATION_REVIEWS` (calibration.ts:1515-1586) is a plain
  const with no `assert*Register` equivalent to
  `assertCalibrationBlockerRegistry` (calibration.ts:1421).
- Fix: add `assertCalibrationDeviationReviews` rejecting duplicate band ids,
  missing range/expiry/source version, unknown source ids and ranges outside
  the band+tolerance.

### M3. First-match lookup hides later reviews

- Where: `deviationReviewFor` uses `reviews.find` (calibration.ts:1610).
- Fix: collect all matches and reject ambiguity, or sort by specificity
  (narrowest range, latest expiry).

## Low

### L1. Extra observations are ignored

- Where: `evaluateCalibrationBands` (calibration.ts:1356-1362) drops
  observations with no band id.
- Fix: report `unregisteredObservations` so a typo in an observation id cannot
  silently remove a band from the evidence.

## Not reproduced

Expired/wrong-range/wrong-sourceVersion reviews are correctly rejected inside
`calibrationAcceptanceGate`; the defect is that the V8 gate does not use that
function.
