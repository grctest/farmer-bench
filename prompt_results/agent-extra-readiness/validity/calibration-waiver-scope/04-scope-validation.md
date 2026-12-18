# Stage 4 — Scope validation (re-audit)

Question: does the lookup check the review's range and sourceVersion against
the band?

**Runtime not re-probed (operator constraint).** Each predicate below is read
from the current source, not from an executed probe.

## What the docs promise

`src/farmbench/validity/calibration.ts#CalibrationDeviationReview`
(calibration.ts:1496–1512) documents the scope fields: `sourceVersion` is the
"Source packet/version the sign-off applies to (scope binding)",
`observedMin`/`observedMax` are the "Inclusive observation range the sign-off
covers; outside it, fail closed", and `expiresOn` is the "ISO date after which
the waiver no longer applies".

## Static trace of each check (current source)

| Scope dimension | Code | Checked against | Verdict |
| --- | --- | --- | --- |
| Band identity | calibration.ts:1611 | `result.id` (band id) | Yes |
| Source identity | calibration.ts:1612 | `result.sourceId` (from the band) | Yes |
| Source version | calibration.ts:1613–1615 | module constant `CALIBRATION_REVIEW_SOURCE_VERSION = 'packet-v1'` (1596) | Yes, but not against the band's source record (F5) |
| Observation range | calibration.ts:1616–1624 | inclusive `observedMin..observedMax` against `result.observed`; missing range or null observation rejects | Yes |
| Expiry | calibration.ts:1625–1627 | `expiresOn >= asOf`; missing expiry rejects | Yes, but `asOf` is wall-clock by default (F4) and the string is unvalidated (F7) |
| Decision | not checked in the lookup | callers check `decision === 'accept'` (1449, 1683, 1703, 1710) | Yes, at call sites |

Additional observations:

- `#evaluateCalibrationBand` computes `withinBand` with the published tolerance
  (`(max-min) * tolerancePct / 100` on either side, calibration.ts:1336–1345),
  so "out-of-range" for review purposes means outside the tolerance band and
  `deviationPct` is measured from the tolerance edge.
- No function validates a review record. `#assertCalibrationBlockerRegistry`
  validates the blocker registry, but a fresh grep confirms no counterpart for
  `#CALIBRATION_DEVIATION_REVIEWS` exists (`assertCalibrationReviewRegistry` has
  no matches in any `*.ts`).
- `src/farmbench/catalog/source-register.ts#SourceRecord` does carry an
  optional `edition` field (source-register.ts:35–36), but `CalibrationBand`
  (calibration.ts:244–257) carries no source version, and `deviationReviewFor`
  never consults `edition`.

## What works

- The range check is inclusive and fails closed on both a missing range and a
  null observation.
- The version check fails closed when a review omits `sourceVersion`.
- A review that matches scope but says `reject` cannot waive.

## What is broken or missing

- The version is checked against one global literal, so "wrong sourceVersion"
  has no per-band meaning (F5).
- Expiry is date-of-process, not date-of-artifact (F4), and is parsed as a
  string (F7).

## How to fix

Put `sourceVersion` (or `edition`) on the band or read it from
`src/farmbench/catalog/source-register.ts#SourceRecord`, compare the review
against that value, add a registry validator, and compare parsed day ordinals.
See **F5, F7** in `findings-and-fixes.md`.

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed | No |
| Reachable | Yes — through `deviationReviewFor` |
| Functional | Yes for band/source/range/expiry; version scope is nominal |
