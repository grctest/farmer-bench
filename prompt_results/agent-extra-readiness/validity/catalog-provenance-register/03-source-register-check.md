# Stage 3 — Source register check

Trace asserting the source register; does it reject an unsourced constant?

**What works [S/R].** `src/farmbench/catalog/source-register.ts#assertSourceRegister:1570-1579` iterates rows, calls `assertSourceRecord` (which validates non-empty `constantId`/`source`/`citation`, finite tolerance, confidence enum, non-empty unit/testId at `:1560-1566`) and rejects duplicate ids. `aggregateCoverage:1590-1604` compares against `REQUIRED_SOURCE_CONSTANT_IDS`. Runtime probe: `assertSourceRegister(SOURCE_REGISTER)` → no throw; `aggregateCoverage` → `required:89, covered:89, coveragePct:100, missing:[]`.

**What is broken [S].** Caller grep found `assertSourceRegister` only in `tests/unit/catalog/source-register.test.ts:24` and `tests/unit/v6-counterfactual-docs.test.ts:42`. No production module calls it — not `scripts/catalog_lint.ts`, not `scripts/calibration-report.ts`, not the gate CLI, not `buildCatalogBundle`. So an unsourced or malformed row would be caught in unit tests but not at load or release time. The register is advisory in production.

**Fix.** Call `assertSourceRegister(SOURCE_REGISTER)` inside `scripts/catalog_lint.ts` and `src/farmbench/catalog/loader.ts#buildCatalogBundle:286`, and add the aggregate-coverage result to `scripts/calibration-report.ts#buildCalibrationRelease:1065` blockers.
