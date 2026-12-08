# Term loan — FarmBench entity audit

**Entity:** `term loan` (Term loan, a longer-dated amortising loan).
**Overall verdict:** **Partially functional** -> **Partially functional** (enhancement pass; verdict unchanged)
**Technical support:** Partially functional — underwriting, disbursement, per-loan interest capitalization, due-date servicing, covenant/lien gates, standing pricing and default memory are wired. The default path and refinance path have material gaps.
**Economic result:** **Not evidenced.** No fixed-seed run was executed; no profitability claim is made.
**Runtime:** not re-probed.

**Enhancement pass:** 3 confirmed / 1 corrected / 0 invalidated / 1 new (all source-verified).

## Fixed evidence setup
- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**.
- Claims are **source-verified** unless labelled otherwise. No tests, check chain, model provider, lat CLI or harness were run.

## Files
- [stage-1-3-terms-opening-pricing.md](stage-1-3-terms-opening-pricing.md)
- [stage-4-6-nightly-gates-standing.md](stage-4-6-nightly-gates-standing.md)
- [stage-7-9-observation-failure-repeatability.md](stage-7-9-observation-failure-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Shape (source-verified)
- Opening is `request_credit` (`tools/registry/finance-credit.ts:156`) → scheduled `credit_disbursement` → Night `settleDueCreditDisbursements` (`engine/finance.ts:733`) → `issueTermLoan` (`engine/finance.ts:413`).
- Interest capitalizes nightly via `accrueTermLoanInterest` (`finance.ts:477`) and due loans are serviced by `serviceDueTermLoans` (`finance.ts:596`), both called from `interestAccrualNight` (`finance/lending-night.ts:100-103`).
- Refinance is a separate registry handler (`tools/registry/finance.ts:566`).
