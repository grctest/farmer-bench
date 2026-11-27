# Stage 4 — Nightly life and deadlines (`operating line`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Systems | `createFinanceSystem` composes ordered Night passes; `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight` (`finance/lending-night.ts:64-189`). |
| Engine | Rate from `DEFAULT_PRIME_PCT` + rating spread + step-up + package spread (`:78-84`); `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `settleDueCreditDisbursements` (`:85-89`); negative cash swept into line (`:90-100`). |
| Deadlines | `OPERATING_LINE_DUE_DAY = 275` (`lender.ts:34`), review window days 1–30 (`:28-31`), `COVENANT_CHECK_DAY = 306` (`:88`), rollover in `covenantsNight` (`lending-night.ts:163-165`). |
| State/invariants | `negativeCashDays`, `insolventDays`, `mandatoryPaymentFailure` persisted; bankruptcy gate in `scoring.ts#bankruptcyReason`. |
| Observation/alert | `get_upcoming_obligations` names loan/covenant deadlines with enabling tools (`finance.ts:805+`); notices from Night passes. |
| Ledger/NAV | Nightly interest postings balanced; NAV reads ledger-derived debt. |
| Symbols | `finance/lending-night.ts#interestAccrualNight/#settlementSweepsNight/#covenantsNight`; `lender.ts#OPERATING_LINE_DUE_DAY/#COVENANT_CHECK_DAY`. |

**Evidence matrix:** nightly accrual/rollover/deadline handling — source-verified; missed-deadline path non-destructive (fine/penalty postings, not state rollback) — source-verified.

**No finding at this stage.** **Regressions:** positive — on day 306 covenants re-evaluate against `computeNav`; negative — a solvent no-op farm produces no debt posting and unchanged hash (per `lat.md/finance-night.md` no-op wrappers).
