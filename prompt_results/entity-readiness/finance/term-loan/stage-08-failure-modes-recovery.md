# Stage 8 - Failure modes and recovery

Verdict: **Partial** (source-verified). Rejections are specific and non-destructive; the default state has no in-run recovery.

## Evidence matrix

| Failure | Rejection | Effect | Recovery | Class |
| --- | --- | --- | --- | --- |
| Insufficient cash at issue | `INSUFFICIENT_FUNDS` (guarantee fee) or cash check | none | `borrow_operating_line` | source-verified |
| Ineligible collateral | pledge validation error | none | pledge an owned asset | source-verified |
| Rating too low | `CREDIT_DENIED` reason `RATING_TOO_LOW` | denial may be recorded by design | improve rating / government direct | source-verified |
| Duplicate request | `DUPLICATE_CREDIT_REQUEST` | none | wait for disbursement | source-verified |
| Missed due date | default recorded, rating/reputation hit, loan quarantined | liability remains | none in-run (`TL-2`) | source-verified |
| Covenant breach | waiver fee, cure-by, spread step-up | priced | cure by day / consent | source-verified |
| Caller-forged price/rate | echoed in `ignoredArgs` | none | - | source-verified |
| Duplicate settlement | `term_loan_default_settled` marker; one repayment per due loan | none | - | source-verified |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | asset retained | `pay_off_lien` -> `release_lien` | source-verified |

## Trace

`request_credit`, `refinance_loan`, `pledge_collateral`, `release_lien`, `pay_off_lien`, plus the Night servicing path; `src/farmbench/runner/dispatcher.ts` asserts invariants on each result.

## Findings

- `TL-2`: a defaulted loan cannot be repaid or refinanced in-run.
