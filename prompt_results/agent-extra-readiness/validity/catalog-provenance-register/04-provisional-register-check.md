# Stage 4 - Provisional register check

**Stage question:** tracing `assertProvisionalCoverage`, are provisional constants
fully enumerated?

## Stage contract

`lat.md/catalog-domains.md` says
`src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` "tags uncalibrated
values", `#assertProvisionalCoverage` "enforces coverage", and "Coverage fails
closed when a low-confidence constant has no inventory row". It also says
`#assertProvisionalEstimate` requires a non-empty owner, issue and value, a finite
non-negative tolerance and `sourceId === constantId`, and that
`assertProvisionalRegister` rejects duplicate ids.

## What works

- The register is populated: 94 `provisional(...)` rows
  (`src/farmbench/catalog/provisional.ts:54-901`), each built by the local
  `provisional()` helper (lines 26-45) which always sets `sourceId = constantId`.
- Every low-confidence source row currently has a provisional row. A static
  comparison of the 93 `confidence: 'low'` source ids with the 94 provisional ids
  finds zero missing entries, so `assertProvisionalCoverage` would pass today.
- The coverage primitive is correct: `untaggedProvisional`
  (`src/farmbench/catalog/provisional.ts:956-967`) and
  `assertProvisionalCoverage` (970-981) fail on missing ids.
- The register is part of the catalog hash through `hashCatalogProvenance`
  (`src/farmbench/catalog/loader.ts:339`), so edits are tamper-evident.

## What is broken or missing for an AI agent

1. **Coverage is not enforced on the load or publication path.**
   `assertProvisionalCoverage` has exactly one production caller:
   `scripts/calibration-report.ts:1264`, inside `buildCalibrationRelease`.
   That script runs in the release workflow
   (`scripts/release.ts:129-139`) but not in `bun run check`
   (`package.json:15`) and not in `createRun`. A run can be created, played,
   scored and reported with a low-confidence source row that has no provisional
   entry. Tests at `tests/unit/catalog/source-register.test.ts:124` are the only
   other callers.
2. **`assertProvisionalRegister` has no production caller at all.** Grep finds
   only `tests/unit/catalog/source-register.test.ts:119` and
   `tests/unit/v6-counterfactual-docs.test.ts:41`. Duplicate ids, empty
   owner/issue/value, negative tolerance or mismatched `sourceId` would not fail
   load or release.
3. **Values are untyped strings with ad-hoc parsing.** `ProvisionalEstimate.value`
   is `string` (`src/farmbench/catalog/provisional.ts:6`). The one runtime price
   consumer parses it with `Number.parseFloat` and only checks finite/positive
   (`src/farmbench/engine/animal-enterprises.ts:91-92`); `fastBearingProvisionalHaircutPct`
   clamps a tolerance instead (`src/farmbench/engine/perennial-blocks.ts:222-230`).
   A unit typo ("500 c/lb", "1.5 lb") silently changes or keeps the price.
4. **No reverse check.** Nothing requires every provisional row to correspond to a
   real constant; rows exist only as strings in this file.

## Evidence chain

`buildCalibrationRelease` (`scripts/calibration-report.ts:1260`) →
`assertProvisionalCoverage` (1264) → `SOURCE_REGISTER.filter(confidence === 'low')`.
Run path: `createRun` → `loadCatalogBundle` → `buildCatalogBundle`
(`src/farmbench/catalog/loader.ts:357-369`) - no provisional call. Publication
path: `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:63`) -
no provisional call.

## Fixes

- Call `assertProvisionalRegister(PROVISIONAL_REGISTER)` and
  `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceSourceConstantIds)`
  from `buildCatalogBundle` (`src/farmbench/catalog/loader.ts:357`).
- Replace `value: string` with a typed `{ value: number | string; unit: string }`
  (or validate `value` against `unit` in `assertProvisionalEstimate`) and make
  consumers read the typed field instead of `Number.parseFloat`.
- Add the inventory cross-check from stage 3 so provisional rows cannot be
  phantoms.
