# Stage 3 - Executed

**Gate:** dispatcher validation/normalization/idempotency route to the real handler; work orders bind qualified resources; scheduler and Night run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Binding enforces qualification | `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:275-390`) called at dispatch | source-verified |
| Specialty mapping | `SPECIALTY_FOR_OPERATION` consumed `:327-345`; `WORKER_SPECIALTIES.machine_operator.minSkill=0.6` (`src/farmbench/engine/workforce.ts:39-46`) | source-verified |
| Earned spray certs satisfy spray_hand | `:331-335` | source-verified |
| Fatigue/cap re-checked each tick | `workerAvailable(worker, order?.lastProgressHours ?? 0)` and `workerWithinDailyShiftCap` (`scheduler/index.ts:309-317`) | source-verified |
| Night pass runs | `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:520-628`, `:1174`) | source-verified |

## Trace

- Public tool/action: `create_work_order`, `activate_work_order`, `assign_task`.
- Registry entry: work-order entries.
- Schema: order args.
- Availability predicate: phase windows.
- Handler: work-order handlers.
- Engine mutation: order progress and crop effects.
- Scheduler/Night caller: `runScheduler`.
- Persisted state/invariants: work orders, worker seams.
- Observation/alert: scheduler notices.
- Ledger/NAV settlement: fuel/wear at order cost.
- Exact source symbols: `operatorQualifiedForOperation`, `runScheduler`.
- Evidence class: source-verified.

## Assessment

Pass: dispatch, certification gates and the hourly seam are all real code paths.
