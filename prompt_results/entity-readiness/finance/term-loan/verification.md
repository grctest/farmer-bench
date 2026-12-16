# Verification and limits — term loan

## Checked

- `src/farmbench/engine/finance.ts` (`issueTermLoan`, `serviceDueTermLoans`, `accrueTermLoanInterest`, `settleDueCreditDisbursements`, `repayOperatingLine`), `src/farmbench/engine/credit.ts` (`creditDecision`, `creditRateBps`, `lenderStandingTermFactor`, `recordLoanDefaultConsequences`), `src/farmbench/engine/lender.ts` (covenants, rollover, lien guard), `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/finance.ts` (`request_credit`, `repay_term_loan`, `refinance_loan`, `get_credit_status`), `src/farmbench/tools/registry/finance-credit.ts`.
- Shared `lat.md/` finance documents (read once for the whole batch).
- No repository file outside `prompt_results/entity-readiness/finance/term-loan/` was written.

## Not run

- No `bun test`, full check chain, model provider or dispatcher probe (no operator authorization). Runtime behavior is **not re-probed**; persona record for a future probe is seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes TL-01..TL-06 (cross-checked, not trusted) |

## Confidence

High on TERM-B (permanent marker) and TERM-D (zero-rate acceptance); medium on TERM-A (intent for lender-approved debt is ambiguous); low on economics.
