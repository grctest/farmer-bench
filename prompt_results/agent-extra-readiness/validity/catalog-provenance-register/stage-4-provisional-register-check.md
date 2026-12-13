# Stage 4 - Provisional register check

Question: trace asserting provisional coverage; are provisional constants fully enumerated?

## What works

`PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts:53`) holds 94 entries built by the `provisional(...)` helper (`provisional.ts:24-50`), each with owner, issue, tolerance, unit, `sourceId = constantId` and a limitation note. `assertProvisionalEstimate` (`provisional.ts:903`) checks non-empty id/value/owner/issue, finite non-negative tolerance, non-empty unit and matching source binding. `assertProvisionalCoverage` (`provisional.ts:965`) fails closed when a low-confidence source constant has no provisional row. `untaggedProvisional` (`provisional.ts:955`) reports required ids missing from the register. `hashCatalogProvenance` includes the whole register (`src/farmbench/catalog/loader.ts:331-337`), so edits to it change the bundle hash.

## What is broken

Coverage is enforced only in the calibration release script: `assertProvisionalCoverage(PROVISIONAL_REGISTER, SOURCE_REGISTER.filter(low).map(...))` at `scripts/calibration-report.ts:1264`. `buildCatalogBundle` never calls it, so a season loads and runs with an incomplete provisional inventory. `assertProvisionalRegister` (`provisional.ts:939`) - the row-validity + duplicate check - has callers only in tests (`tests/unit/catalog/source-register.test.ts:101`, `tests/unit/v6-counterfactual-docs.test.ts:40`), never in production code.

Because the register is an explicit list, a *new* uncalibrated constant added to code or catalogs has no row and nothing notices. The register only fails closed for low-confidence rows that already exist in `SOURCE_REGISTER`.

## Fix

Call `assertProvisionalRegister(PROVISIONAL_REGISTER)` and `assertProvisionalCoverage(...)` from `buildCatalogBundle` (or from `loadCatalogBundle` before caching), and add a reverse check that every catalog/code constant marked estimate is present. Keep the calibration script call as a second belt.

Runtime: not re-probed.
