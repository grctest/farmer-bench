# Stage 5 - Expiry check

## Does an expired review stop keeping a band green?

**Yes, if the caller's date is honest (source-verified).**

`deviationReviewFor` rejects `expiresOn < asOf` (calibration.ts:1625-1627).
`asOf` defaults to `calibrationReviewAsOf()` =
`new Date().toISOString().slice(0, 10)` (calibration.ts:1404-1407), so the
production path uses the wall clock.

## Weaknesses

- `asOf` is a public parameter of `calibrationAcceptanceGate`,
  `calibrationEvidence` and `deviationReviewFor`. A caller can pass a date
  before `expiresOn` and resurrect an expired waiver. No caller in the repo
  passes one (the script uses the default), so this is an API hazard rather
  than a live release bug.
- Comparison is lexicographic on strings: `'2027-12-31' < '2027-12-31T12:00'`
  is true, so an ISO datetime `asOf` expires the review on its own expiry day.
  Fail-closed, but surprising.
- `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` is a documented deterministic
  baseline (calibration.ts:1594) yet nothing uses it as the default, so
  reproducibility requires the caller to pass it.
