# Stage 7 - Service quality and gates

Verdict: **Functional.** All seven covenants and all six package documents are evaluated from state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Seven covenants defined | `lender.ts#LENDER_COVENANTS:76-84` | source-verified |
| All seven evaluated | `lender.ts#covenantResults:470-527` returns one result per name | source-verified |
| Working capital < 500,000c breaches | `lender.ts#COVENANT_THRESHOLDS:90-95`, `:482-488` | source-verified |
| Debt/NAV > 0.6 breaches | `lender.ts:489-494`; NAV from `scoring.ts#computeNav` at the Night call | source-verified |
| Current ratio < 1.2 breaches | `lender.ts:495-500` | source-verified |
| Capex > 200,000c breaches | `lender.ts:501-506`; capex accrued by `credit.ts#withCovenantCapex`, reset day 1 (`lending-night.ts:159-167`) | source-verified |
| New debt / collateral sale / insurance covenants read state | `lender.ts#covenantInputsFromState:1025-1058` | source-verified |
| Six documents required for completeness | `lender.ts#LENDER_PACKAGE_DOCUMENTS:63-70`, `#lenderPackageStatus:109-117` | source-verified |
| A missing document changes terms, not only a label | `lender.ts#operatingLineLimit:393-398` | source-verified |
| A covenant miss changes terms | `lender.ts:1111-1166` posts fee and step-up; `:1169-1210` defaults | source-verified |
| Insurance covenant uses a live policy, not a caller claim | `lender.ts:1053` -> `insurance-engine.ts#cropPolicyActiveFor` | source-verified |
| Five thresholds: four numeric covenant thresholds plus the advance rate | `lender.ts:90-95`, `:48` (advance 60%) | source-verified |

## Trace

Night day 306+ -> `checkLenderCovenants` -> `covenantInputsFromState` (cash, receivables, inventory, prepaid, debt, payables, taxes payable, NAV, capex funds, markers, insurance) -> `covenantResults` -> breach pricing/default. Package: `file_lender_package` -> `lenderFiledDocuments` -> `lenderPackageStatus` -> `operatingLineLimit`.

## Notes

- The covenant inputs are documented proxies (working capital from ledger balances, NAV from `computeNav`), not a separate lender model.
- No caller label can satisfy a covenant: `insuranceMaintained` and the marker covenants are read from state.
