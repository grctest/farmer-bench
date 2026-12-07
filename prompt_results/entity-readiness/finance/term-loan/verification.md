# Term loan — verification

## Fixed setup
- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**. Runtime **not re-probed**.

## Verified (source-verified)
- `issueTermLoan` validates terms, rejects duplicate ids, applies the standing factor, and posts balanced cash/term_loan entries (`engine/finance.ts:413-474`).
- `settleDueCreditDisbursements` issues a term loan per due `credit_disbursement`, records collateral pledges, cleans funds keys and removes the scheduled item (`finance.ts:733-818`).
- `accrueTermLoanInterest` capitalizes integer-cent interest per loan and posts it (`finance.ts:477-527`).
- `serviceDueTermLoans` pays due loans from cash, draws the line first, and records default on shortfall (`finance.ts:596-667`).
- `request_credit` rejects a second pending product and D-rated farms, and ignores caller rate/tenor args (`tools/registry/finance-credit.ts:130-232`).
- Covenant check day 306 and thresholds (`lender.ts:90-98`), lien/payoff gates (`lender.ts:767-825`), and standing pricing (`credit.ts:777-780`, `finance.ts:436-445`).
- NAV includes term-loan balances (`scoring.ts:618-622`).

## Not verified
- Runtime 365-day servicing, second-year persistence, or profitability for seed 42.
- Whether any other subsystem removes a defaulted loan (none found by `rg defaultedLoanId`).
- `availableToolsForState` gating.

## Queries / reads used
- `grep "refinance_loan|refinanceLoan|defaultedLoanId"` across `src/farmbench`
- `grep "term_loan|operating_loan|accrued_interest"` in `scoring.ts`
- Reads of `lat.md/finance.md`, `lat.md/finance-night.md`, `engine/finance.ts`, `engine/credit.ts`, `engine/lender.ts`, `engine/finance/lending-night.ts`, `engine/scoring.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied upon.
