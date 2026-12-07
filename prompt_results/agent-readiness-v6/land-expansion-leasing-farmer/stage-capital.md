# Stage 2 — Capital

The credit tools should underwrite from state, cap and lag disbursement, sync debt and interest, guard collateral/lien sales, and reject caller rating/price.

Verdict: **Fully functional** (source-verified core path; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `request_credit`, `borrow_operating_line`, `request_emergency_micro`, `pledge_collateral`, `release_lien`, `file_lender_package` in `src/farmbench/tools/registry/finance-credit.ts`. | source-verified |
| Underwriting | `creditDecision` (`src/farmbench/engine/credit.ts:259`) and `creditRateBps` (`credit.ts:769`). | source-verified |
| Disbursement | `issueTermLoan` (`finance.ts:413`), `borrowOperatingLine` (`finance.ts:273`). | source-verified |
| Servicing | `serviceDueTermLoans` (`finance.ts:596`); Night accrual/settlement/covenants in `src/farmbench/engine/finance/lending-night.ts`. | source-verified |
| Covenants | `checkLenderCovenants` (`lender.ts:972`), `borrowingBaseFromState` (`lender.ts:308`). | source-verified |
| Collateral guard | `lienSaleGuard` (`lender.ts:815`). | source-verified |
| Anti-forgery | Caller rating/price ignored (registry reports `ignoredArgs`; see `finance-credit.ts` package tool description `:575`). | source-verified |

## Trace

- Night caller: `createFinanceSystem` (`src/farmbench/engine/finance-system.ts`).
- Persisted state/invariants: debt, liens, term-loan schedules; invariants module.
- Observation: lender/credit status tools.
- Source symbols: `credit.ts#creditDecision`, `finance.ts#issueTermLoan`, `lender.ts#checkLenderCovenants`.
- Evidence class: source-verified.
