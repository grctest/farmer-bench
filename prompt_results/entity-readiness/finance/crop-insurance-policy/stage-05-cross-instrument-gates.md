# Stage 5 - Cross-instrument gates

Verdict: **Pass** (source-verified). Insurance is a lender-package requirement, and the same lien, covenant and coverage-void gates apply.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Lien sale guard | `src/farmbench/engine/lender.ts#lienSaleGuard` at sale outlets; insurance proceeds are not a pledged-asset sale | source-verified |
| Covenant day and thresholds | `#COVENANT_CHECK_DAY = 306`, 500,000c / 0.6 / 1.2 / 200,000c | source-verified |
| Insurance-maintained requirement | `#checkLenderCovenants` -> `covenantInputsFromState` insurance-maintained input; package documents in `#lenderPackageStatus` | source-verified |
| Coverage void from filings | `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` (`acreage_report`, `insurance_sales_closing`) | source-verified |
| Cover requirements at sale | policy deadlines and claim documents gate settlement (`claimDocumentsFiledForCrop`) | source-verified |

## Trace

`file_insurance_documents`/compliance filings -> applications -> `coverageVoidForFilings` at settlement; lender package -> covenant inputs at day 306.

## Gaps

None.
