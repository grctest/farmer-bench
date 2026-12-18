# Stage 5 — Expiry check (re-audit)

Question: does an expired review stop keeping a band green?

**Runtime not re-probed (operator constraint).** The verdict below is a static
trace of the current expiry comparison.

## What the docs promise

`#CalibrationDeviationReview.expiresOn` is "ISO date after which the waiver no
longer applies" (calibration.ts:1508–1509), and `#deviationReviewFor` is the
"Expiry uses the caller's artifact date or the UTC date" seam
(calibration.ts:1598–1602).

## Static trace (current source)

1. `#deviationReviewFor` (calibration.ts:1625–1627):
   `if (review.expiresOn === undefined || review.expiresOn < asOf) return false;`
   The comparison is lexical on ISO `YYYY-MM-DD` strings, so an expired review
   (`expiresOn < asOf`) does not match; an expiry equal to `asOf` is still valid
   (inclusive day).
2. No match → `null` → `#calibrationAcceptanceGate` records
   `${id}: unreviewed out-of-band deviation` (calibration.ts:1449–1452) →
   `ok: false` → the calibration report exits 1 (calibration-report.ts:1442–1446).
3. `#calibrationEvidence` sets `waived: false` for the same metric
   (calibration.ts:1683) → V8's `#evaluateCalibration` counts it as failed
   (gates.ts:1033–1038) → V8 fails.

So on the producer side an expired review is correctly inert.

## Where the date comes from

- `#calibrationReviewAsOf` returns `new Date().toISOString().slice(0, 10)`
  (calibration.ts:1404–1407), the UTC date of the process.
- `#calibrationAcceptanceGate` and `#calibrationEvidence` default to it
  (calibration.ts:1419, 1664), and
  `scripts/calibration-report.ts#buildCalibrationRelease` passes no date
  (calibration-report.ts:1310–1314) — re-confirmed this run.
- `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (calibration.ts:1594) exists as a
  "deterministic review baseline" but a fresh grep finds its only references in
  `tests/unit/validity/calibration.test.ts` (lines 14, 76, 108, 213).

All five committed reviews expire `2027-12-31`, so as of this audit they are all
unexpired. The two live reviews (`soybean-planting-loss-late`, `soil-ph-optimum`)
are the ones whose scope currently matches the observations (see F6).

## What works

- Expiry is enforced wherever a review is consumed by the producer, and a
  missing `expiresOn` fails closed.
- An expired review cannot turn the acceptance gate green.

## What is broken or missing

- The verdict depends on the machine clock rather than the artifact/run date,
  so evidence is not reproducible across the expiry boundary, and the published
  deterministic baseline is dead code (F4).
- `expiresOn` is not validated as a date; a malformed value can read as
  unexpired (F7).
- On the V8 consumer side, an expired review's effect is invisible: V8 trusts
  the `waived` boolean, so a stale artifact built before expiry still passes
  after expiry (F1).

## How to fix

Thread an explicit `asOf` (artifact date or run clock) through
`#buildCalibrationRelease`, default it to `CALIBRATION_REVIEW_AS_OF`, validate
ISO dates, and add the V8 calibration verifier from F1 so expiry is re-checked at
the gate. See **F1, F4, F7** in `findings-and-fixes.md`.

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed | No |
| Reachable | Yes — `deviationReviewFor` in the calibration report |
| Functional | Yes in the producer; not re-checked at V8 |
