# Stage 3 - Source register check

## Is the register consulted on load, not just declared?

**Yes for shape and required coverage (source-verified).**

`buildCatalogBundle` (loader.ts:357-367) calls:

1. `assertSourceRegister(SOURCE_REGISTER)` (source-register.ts:1649) -
   validates every row's shape/invariants.
2. `assertOperatorEvidenceRegistered()` (loader.ts:346-353) - for every
   `operator-dataset` row, `assertSourceProvenanceEvidence(records,
   {requireFor: operatorConstantIds})` must find a documented evidence file,
   dataset id and the registered content hash.
3. `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` and
   throws on any missing required constant.

## Does it reject an unsourced constant?

- A constant listed in `REQUIRED_SOURCE_CONSTANT_IDS` with no register row is
  rejected (loader.ts:363-367). That is the real fail-closed check.
- A catalog constant that is *not* required and has no row is not detected at
  load; only `summarizeCalibrationSourceCoverage` (calibration-coverage.ts) in
  the calibration report checks band/source alignment.
- `assertSourceRegister` validates rows, not that the file's content hash
  matches: `verifyOperatorEvidenceIntegrity` (operator-evidence-integrity.ts:74)
  is exported on the ops barrel but has no non-test caller in `src`/`scripts`.
