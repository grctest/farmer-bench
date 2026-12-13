# Stage 1 - Identity and terms

Verdict: **Pass** (source-verified). The term loan is a typed persisted record whose terms are validated by the engine and read back by status tools; caller rate/tenor labels are discarded.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Record shape | `TermLoanState` in `src/farmbench/engine/state/types.ts` (id, balanceCents, annualInterestBps, dueYearIndex, dueDay, optional micro period stamp) | source-verified |
| Engine-validated terms | `src/farmbench/engine/finance.ts#issueTermLoan` rejects empty id, non-positive/non-integer balance, negative/non-integer bps, bad due date, already-due date and duplicate id | source-verified |
| Catalog/product terms | `src/farmbench/engine/credit.ts#CREDIT_PRODUCTS`, `#CREDIT_PRODUCT_TERM_DAYS`, `#creditRateBps`, `#DEFAULT_PRIME_PCT` | source-verified |
| Collateral requirements | `#COLLATERAL_ADVANCE_PCT = 60`, `#pledgedCollateralValueCents`, `#pledgedCollateralHeadroomCents`; package/covenant gates in `src/farmbench/engine/lender.ts` | source-verified |
| Caller rate/tenor ignored | `src/farmbench/tools/registry/finance-credit.ts#request_credit`: `#CREDIT_RATE_TENOR_ARG_KEYS` echoed in `ignoredArgs`; rating is state-derived | source-verified |
| Status exposes loans | `src/farmbench/tools/registry/finance.ts#get_credit_status` `termLoans` + `defaultedLoanId`; `#get_lender_status` also lists them | source-verified |

## Trace

`request_credit` (`financeCreditToolEntries`, phase `M/A/E`) -> applications/funds -> scheduled `credit_disbursement` -> Night `settleDueCreditDisbursements` -> `issueTermLoan` -> `finance.termLoans` -> `get_credit_status`/`get_upcoming_obligations` -> NAV liability.

## Gaps

None.
