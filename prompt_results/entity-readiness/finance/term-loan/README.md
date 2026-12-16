# Term loan — entity readiness audit

Prompt: `prompts/plan-prompt/finance-02-term-loan.md`. Snapshot `04d291f4c` (2026-12-16).

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — issuance, pricing, amortisation service, repayment, refinance guard and default memory are live; covenant accounting of new term debt and the auto-draw path have gaps. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record if a probe is authorized: seed `1`, default ruleset, standard opening scenario, horizon 365 days. No probe was run; runtime behavior is **not re-probed**.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/finance.ts#issueTermLoan` · `#serviceDueTermLoans` · `#accrueTermLoanInterest` · `#settleDueCreditDisbursements` · `src/farmbench/engine/credit.ts#creditDecision` · `#lenderStandingTermFactor` · `src/farmbench/tools/registry/finance-credit.ts#request_credit` · `src/farmbench/tools/registry/finance.ts` (`repay_term_loan`, `refinance_loan`, `get_credit_status`) · `src/farmbench/engine/lender.ts#LENDER_COVENANTS` · `#COVENANT_CHECK_DAY`.
