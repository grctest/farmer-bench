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

## Enhancement pass

Re-verified from current source (runtime still not re-probed; fixed setup unchanged):

- TL-F1 reproduced with corrected scope: `serviceDueTermLoans` still returns after recording a default without marking or removing the loan (`finance.ts:630-636`), so later due loans in the same Night are skipped. The "re-applies every Night" consequence is bounded by terminal bankruptcy (`scoring.ts:1516-1519`; runner breaks at `lifecycle-drivers.ts:1403,1435,1708` and `dispatcher.ts:1196`), so the ten-Night scenario is withdrawn.
- TL-F2 reproduced: inline replacement construction, no standing factor, no horizon check (`finance.ts:566-686`).
- TL-F3 reproduced: `get_credit_status` omits per-loan detail that `get_lender_status` publishes (`finance.ts:1199-1253` vs `:1465-1472`).
- TL-F4 reproduced: `scoring.ts:1341-1349` estimates a full year of interest on the already capitalized balance.
- New: the approval response and disbursement notice publish the pre-standing-factor rate while the loan record accrues the adjusted one (`finance.ts:436-445,802-814`; `finance-credit.ts:515-541`) → NEW-01.

Queries used in this pass: `grep` for `bankruptcyReason\(|defaultedLoanId|accruedLiabilitiesCents|terminalSettlementPayout`, `recordDefaultReputation|adjustReputation`, `refinance_loan|refinanceLoan`; reads of `engine/finance.ts`, `engine/scoring.ts`, `engine/credit.ts`, `engine/finance/lending-night.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts` and `lat.md/finance.md`.

What could not be re-verified: runtime 365-day servicing, second-year persistence, profitability, and whether another subsystem ever removes a defaulted loan. Those stay not re-probed.

Enhancement evidence classes: source-verified for every original and new finding; no committed-artifact or runtime-probed claim was added.
