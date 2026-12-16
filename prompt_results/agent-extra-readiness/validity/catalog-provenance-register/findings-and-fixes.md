# Findings and fixes - catalog provenance register

## High

### H1. Provisional coverage is not enforced at load

- Where: `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage`
  (provisional.ts:966) and `#assertProvisionalRegister` (940) have no caller in
  `loadCatalogBundle`/`buildCatalogBundle`; only
  `scripts/calibration-report.ts:1264` calls coverage, and the register assertion
  has no non-test caller.
- Why it matters: a new low-confidence constant without a provisional row still
  loads and can run `--seed 1`.
- Fix: call `assertProvisionalRegister(PROVISIONAL_REGISTER)` and
  `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceSourceConstantIds)`
  from `buildCatalogBundle` (loader.ts:356), or add them to a required
  `verifyCatalogProvenance()` used by both the loader and the calibration report.

### H2. Operator evidence file is never verified against its declared hash

- Where: `src/farmbench/catalog/operator-evidence-integrity.ts#verifyOperatorEvidenceIntegrity`
  (line 74) is exported via `src/farmbench/public/ops-validity.ts:9` but has no
  non-test caller; `assertSourceProvenanceEvidence` only checks that the
  declared hash exists on the row.
- Why it matters: the checked-in `scripts/data/calibration-evidence.json` can
  change without failing any load or publication check.
- Fix: call it from `buildCatalogBundle` (fail on `verified:false`) and from the
  calibration report; the docs already describe the hash as pinned.

## Medium

### M1. New non-required constants are not required to be registered

- Where: `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)`
  (loader.ts:359-367).
- Fix: derive `REQUIRED_SOURCE_CONSTANT_IDS` from the catalog rather than a
  hand list (or add a lint that every catalog price has a source row), so a new
  constant cannot slip in unregistered.

### M2. Register coverage is not part of the publication evidence

- Where: `ValidityEvidence` has no catalog-provenance section consumed by
  `validityReleaseReport`; `writeSeasonReport` only compares a hash
  (reports.ts:624-628).
- Fix: add a V8-adjacent evidence field carrying
  `{sourceCoverage, provisionalGap, operatorEvidenceIntegrity}` and fail
  publication when non-empty.

## Low

### L1. `assertSourceRegister` re-validates a static constant on every load

- Where: loader.ts:357. Cheap and harmless, but it cannot catch a register that
  is *stale* relative to the catalog - only `summarizeCalibrationSourceCoverage`
  in the calibration report can.
