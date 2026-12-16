# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Owner is bound as a real operator | `runScheduler` dispatches through `selectNextQueuedOrder` and `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:275-330`) | source-verified |
| Owner qualification branch is real code, not a caller boolean | `operatorQualifiedForOperation` returns early for `'W-owner'`: fatigue >= 90 refuses; `haul`/`transport_machine` apply `cdlGateForHaul` with `FARM_CDL_EXEMPT_MILES`; otherwise true (`scheduler/index.ts:281-298`) | source-verified |
| Owner is certification-exempt but hired hands are not | certification gates run only in the `operatorId !== 'W-owner'` branch (`scheduler/index.ts:298-340`) | source-verified |
| Night systems run without `state.labour` | `runNightDomainPasses` is invoked on both hired-crew and owner-only farms (`src/farmbench/engine/labor-system.ts:1172-1174`, `:520-628`) | source-verified |
| Owner hours reach persisted wellbeing | `advanceOwnerWellbeingTick` writes `workedHoursToday` from per-operator hours and `advanceOwnerWellbeing` (`labor-system.ts:381-423`) | source-verified |
| Owner hours do NOT reach the worker seam | `recordOperatorHoursWorked` returns state unchanged when `operatorId === 'W-owner'` (`src/farmbench/engine/labor.ts:594-596`) | source-verified |

## Trace

- Public tool/action: `create_work_order`, `activate_work_order`, `assign_task`, phase advance.
- Registry entry: work-order and task entries.
- Schema: order args.
- Availability predicate: phase windows.
- Handler: work-order handlers → `runScheduler`.
- Engine mutation: order progress; `extendedSystems.wellbeing` at Night.
- Scheduler/Night caller: `runScheduler` and `advanceOwnerWellbeingTick` inside `runNightDomainPasses`.
- Persisted state/invariants: `workOrders`, `extendedSystems.wellbeing`.
- Observation/alert: scheduler notices; `ownerHoursStatusForState`.
- Ledger/NAV settlement: owner labour posts nothing.
- Exact source symbols: `operatorQualifiedForOperation`, `recordOperatorHoursWorked`, `advanceOwnerWellbeingTick`.
- Evidence class: source-verified.

## Assessment

Partial. The scheduler and Night pass do execute for the owner, but the owner's worked hours are split across two authorities (wellbeing seam vs. `workerSeams`) and never enter the shared daily-hours seam - see OWN-A2.
