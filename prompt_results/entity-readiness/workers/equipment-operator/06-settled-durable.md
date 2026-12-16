# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive tick, phase and year boundary.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Wage accrual once | `updateWorkerDay` (`src/farmbench/engine/labor.ts:171-191`) then Night two-phase settlement | source-verified |
| Single cash debit | `pay_payroll` in `laborPayrollToolEntries` | source-verified |
| Penalty and comp | `payrollPenaltyCents`, `workersCompPremiumCents` (`src/farmbench/engine/labour-management.ts`) | source-verified |
| Invariants | `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:115`) | source-verified |
| Year boundary | worker state persists in `FarmState`; no yearly deletion found | source-verified (absence) |

## Trace

- Public tool/action: `pay_payroll`.
- Registry entry: `laborPayrollToolEntries`.
- Schema: payroll args.
- Availability predicate: labor domain.
- Handler: payroll handler.
- Engine mutation: cash and wages payable.
- Scheduler/Night caller: `createLaborSystem`.
- Persisted state/invariants: `labour.wagesPayableCents`.
- Observation/alert: payroll notices.
- Ledger/NAV settlement: `postLedgerEntry`.
- Exact source symbols: `settleWorkerPay`, `postLedgerEntry`.
- Evidence class: source-verified.

## Assessment

Pass with caveat: overtime is priced from the worker's own `shiftHours` but the daily accumulation seam is reset at Night, so a same-day payroll/settlement ordering bug would be the place to probe (no defect found in source).
