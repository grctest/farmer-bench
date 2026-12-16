# Stage 6 - Settled and durable

**Gate:** cash/inventory/NAV post once; invariants survive tick and year.

| Check | Evidence | Class |
|---|---|---|
| One wage settlement | Night accrual + single `pay_payroll` debit | source-verified |
| Duty seam invariant | `assertStandingDutiesState` (`src/farmbench/engine/state/invariants-extra.ts`) | source-verified |
| Bounded records | `MAX_STANDING_DUTIES=16`, `MAX_DUTY_COMPLETIONS=64` (`src/farmbench/engine/workforce.ts`) | source-verified |
| State in FarmState | `labour`, `extendedSystems` persisted | source-verified |

Trace: tool `pay_payroll` · registry labor-payroll · mutation cash/wages · Night labour · invariant hub · observation payroll notices · ledger `postLedgerEntry` · symbols `settleWorkerPay` · source-verified.

Assessment: Pass.
