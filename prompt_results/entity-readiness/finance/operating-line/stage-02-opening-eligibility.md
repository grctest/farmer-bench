# Stage 2 - Opening and eligibility

Verdict: **Pass** (source-verified). The line is open in the opening state; each draw checks the published ceilings, posts cash once through the ledger and records the loan on the balance sheet; a refused draw posts nothing.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Opening line recorded with state-derived cap | `src/farmbench/engine/scenario.ts` finance opening (`operatingLineCents: 5_000_000`, `debtCents: 0`) | source-verified | Pass |
| Draw checks tier cap + collateral headroom | `src/farmbench/tools/registry/finance.ts#borrow_operating_line` -> `pledgedCollateralHeadroomCents`; `LOAN_LIMIT_EXCEEDED` with `get_lender_status` | source-verified | Pass |
| Draw checks persisted lender package limit | same handler: `lenderLineLimitCents(funds, yearIndex)` + headroom | source-verified | Pass |
| Cash and debt post once | `src/farmbench/engine/finance.ts#borrowOperatingLine`: ledger `cash` debit / `operating_loan` credit, then `debtCents` update | source-verified | Pass |
| Refused draw posts nothing | `LOAN_LIMIT_EXCEEDED`/`VALIDATION_ERROR` return the input state | source-verified | Pass |
| Fractional draw is a validation error | `Number.isSafeInteger(amount)` check | source-verified | Pass |
| Repayment clears interest first | `#repayOperatingLine`: `accrued_interest` debit then `operating_loan` debit, cash credit | source-verified | Pass |

## Trace

`borrow_operating_line`/`repay_operating_line` (`M/A/E`) -> ceiling checks ->
`borrowOperatingLine`/`repayOperatingLine` -> `applyEffects` ledger -> `debtCents` -> Night interest -> `get_credit_status` -> NAV (`debt` liability) -> invariants (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`).

## Gaps

None at this stage.
