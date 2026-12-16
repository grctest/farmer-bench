# Stage 6 - Settled and durable

**Gate:** cash/receivables/inventory/NAV post once; invariants and snapshots survive tick, phase and year.

| Check | Evidence | Class |
|---|---|---|
| Pay accrues once then settles once | `updateWorkerDay` (`src/farmbench/engine/labor.ts:171-191`) + Night two-phase + `pay_payroll` | source-verified |
| Penalty and comp | `payrollPenaltyCents`, `workersCompPremiumCents` (`src/farmbench/engine/labour-management.ts`) | source-verified |
| Invariants | `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:115`) | source-verified |
| Soil tests persist in state | `field.soilTests` is part of `FarmState` | source-verified |

Trace: tool `pay_payroll` · registry `laborPayrollToolEntries` · handler payroll · mutation cash/wages · Night labour pass · persisted `labour`, `fields` · observation payroll notices · ledger `postLedgerEntry` · symbols `settleWorkerPay` · source-verified.

Assessment: Pass.
