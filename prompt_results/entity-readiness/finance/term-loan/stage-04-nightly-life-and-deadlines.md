# Stage 4 — Nightly life and deadlines (`term loan`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Systems | `interestAccrualNight` → `settlementSweepsNight` → `covenantsNight` in `createFinanceSystem` order. |
| Engine | `accrueTermLoanInterest`, `serviceDueTermLoans`, `settleDueCreditDisbursements` (`finance/lending-night.ts:86-89`); `rolloverOperatingLine` (`:164`); `applyOverdraftDistress` (`:165`). |
| Deadlines | `OPERATING_LINE_DUE_DAY = 275` (`lender.ts:34`), `COVENANT_CHECK_DAY = 306` (`:88`), review window 1–30 (`:28-31`); term loan due date persisted per loan. |
| State/invariants | `negativeCashDays`, `insolventDays`, mandatory payment failure persisted; bankruptcy gate `scoring.ts#bankruptcyReason`. |
| Observation/alert | `get_upcoming_obligations` names loan/covenant deadlines with enabling tools; Night notices for penalties/defaults. |
| Ledger/NAV | Interest and payments post balanced legs; NAV reads ledger-derived debt. |
| Symbols | `finance/lending-night.ts#interestAccrualNight/#settlementSweepsNight/#covenantsNight`; `finance.ts#accrueTermLoanInterest/#serviceDueTermLoans`. |

**Evidence matrix:** nightly accrual/payment/rollover with fixed deadline — source-verified; missed-deadline path posts fines/default consequences rather than rolling back — source-verified.

**No finding at this stage.** **Regressions:** positive — day 306 covenants evaluate against `computeNav`; negative — a loan paid on its due day reduces balance exactly once.
