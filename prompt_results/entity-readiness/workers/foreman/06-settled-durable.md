# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes relevant assets/liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Wages accrue once | `updateWorkerDay` accrues `payAccruedCents` (`src/farmbench/engine/labor.ts:171-191`); Night two-phase settlement then `pay_payroll` debits once (`lat.md/machinery-labor.md`) | source-verified (documented + source) |
| Payroll penalty and comp premium | `payrollPenaltyCents`, `workersCompPremiumCents` (`src/farmbench/engine/labour-management.ts`) | source-verified |
| Hierarchy invariant | `assertOrgHierarchy` (`delegation.ts:144-230`) | source-verified |
| Task/worker state in FarmState | `taskAssignments`, `workerSeams`, `labour` in `src/farmbench/engine/state/types.ts` | source-verified |
| Year boundary | no foreman-specific reset found; payroll deadline state is preserved until settlement (`lat.md/machinery-labor.md`) | source-verified (absence) |

## Trace

- Public tool/action: `pay_payroll`, phase advance.
- Registry entry: `laborPayrollToolEntries`.
- Schema: payroll args.
- Availability predicate: labor domain.
- Handler: payroll handler.
- Engine mutation: wages payable drawdown, cash.
- Scheduler/Night caller: `createLaborSystem`.
- Persisted state/invariants: `labour.wagesPayableCents`, worker seams.
- Observation/alert: payroll notices.
- Ledger/NAV settlement: wages expense.
- Exact source symbols: `settleWorkerPay`, `postLedgerEntry`.
- Evidence class: source-verified.

## Assessment

Pass with caveat: settlement and invariants are one-shot and durable, but the override floor means the foreman's review authority rarely settles anything at defaults (F-FOR-A1).
