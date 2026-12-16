# Stage 1 - Orientation

## What the docs promise

`lat.md/validity.md#Calibration and performance`: per-domain bands are the
finer gate; `evaluateCalibrationBands` compares modeled values with
`CALIBRATION_BANDS` tolerances and `calibrationAcceptanceGate` turns
dispositions into a publish decision; "Fail-closed deviation waivers are scoped
and expire through `CALIBRATION_DEVIATION_REVIEWS` and `deviationReviewFor`";
"an out-of-band calibration metric passes only with `waived: true`"
(`lat.md/validity.md#Publication gates`).

## What the agent sees

- `CALIBRATION_DEVIATION_REVIEWS` (calibration.ts:1515-1586) is a static list of
  five accept reviews, each carrying `bandId`, `sourceId`, `sourceVersion`,
  `observedMin`, `observedMax`, `expiresOn: '2027-12-31'`, owner, issue and
  rationale.
- `CALIBRATION_BANDS` (calibration.ts:396+) is the band table; each band has
  `id`, `sourceId`, `min`, `max`, `unit`, `tolerancePct`, `domain`, `testId`.
- The calibration report prints `acceptanceDeviations` (non-pass bands, first
  50) and `deviationReviews` (scripts/calibration-report.ts:1430-1433).

## Rules an agent must infer

A review is only usable when the source version is exactly
`CALIBRATION_REVIEW_SOURCE_VERSION` (packet-v1), the observation is inside the
review's inclusive range, and today is on or before `expiresOn`
(calibration.ts:1598-1631).
