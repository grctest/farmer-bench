# Stage 3 — Pricing and settlement math (collateral/lien)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Payoff priced from ledger | `pay_off_lien` pays `accountBalanceCents(ledger, 'operating_loan')`, not a caller amount; accrued interest and term loans stay outstanding | Pass |
| Debt reconciled | `syncDebt(state, remainingDebtCents)` keeps `finance.debtCents` aligned with the payoff | Pass |
| Payoff artifact per collateral | `recordLienPayoff` idempotent; `hasLienPayoff` gates release | Pass |
| Release requires payoff | `release_lien` returns `PAYOFF_REQUIRED` with `enablingTool: pay_off_lien` | Pass |
| Release idempotent | `recordLienRelease` returns unchanged when already released; refuses unknown pledge/payoff | Pass |
| Guard decision single-sourced | `lienSaleGuard` and `lienSaleStatusForLot` share `lienSaleDecision`, including `enablingTool` | Pass |

Trace: `pay_off_lien`, `release_lien`, `src/farmbench/engine/lender.ts#lienSaleDecision`, `#recordLienRelease`. No finding.
