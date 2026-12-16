# Stage 4 - Provisional register check

## Are provisional constants enumerated and checked?

**Enumerated yes; checked on load no (source-verified).**

- `PROVISIONAL_REGISTER` (provisional.ts) is a static list of
  `ProvisionalEstimate` rows. `assertProvisionalEstimate` requires a non-empty
  owner/issue/value, finite non-negative tolerance, and `sourceId === constantId`;
  `assertProvisionalRegister` (provisional.ts:940-954) rejects duplicates.
- `assertProvisionalCoverage(records, lowConfidenceConstantIds)`
  (provisional.ts:966-977) throws when a low-confidence source constant has no
  inventory row.
- **Callers:** `scripts/calibration-report.ts:1264` only. Neither
  `loadCatalogBundle` nor `buildCatalogBundle` calls either assertion, and
  `assertProvisionalRegister` has no non-test caller at all.

## Consequence

The docs' "coverage fails closed" is true in the calibration report and false
at catalog load. A new low-confidence constant without a provisional row still
loads, and a fixed-seed season runs with it. It would be caught by the release's
calibration step (which exits nonzero), not by the run.

## Also

`hashCatalogProvenance` includes the register, so adding/removing a provisional
row moves the bundle hash - but failing to add one is invisible.
