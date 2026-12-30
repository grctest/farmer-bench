# Gate 03 — Executed

Pass criteria: dispatcher validation, normalization and idempotency route to the real
handler; synchronous actions mutate state; work orders bind qualified resources or queue
with an actionable activation path; scheduler/Night systems actually run.

| Action | Handler → engine mutation | Evidence |
|---|---|---|
| hire | `hireWorker` appends `WorkerState`, `upsertWorkerSeam` writes reliability/no-show/comp, `postLedgerEntry` debits labor / credits cash | source-verified |
| assign chore | `planChore` → `updateWorkerDay` (fatigue, pay), `choreHoursByOperator` seam, `recordOperatorHoursWorked` | source-verified |
| soil test | `createSoilTestRecord` → append `field.soilTests` (+ `soilTestNitrateCredits` at Night) | source-verified |
| scout | `scout_field` appends a noisy field observation (`scout_field` handler) | source-verified |
| work order bind | `createSchedulerSystem` → `operatorQualifiedForOperation` → `runScheduler` | source-verified |
| delegate | `delegateWorkOrder` sets `order.operatorId` and `WORK_ORDER_DELEGATED` notice | source-verified |
| payroll | `createLaborSystem` Night → `settleWorkerPay` → `wagesPayableCents`, `pay_payroll` single debit | source-verified |
| night passes | `runNightDomainPasses` (performance, delegation, work windows, herd, compliance, …) called from `createLaborSystem` on every Night | source-verified |

- Dispatcher validation/phase gate/idempotency: `src/farmbench/runner/dispatcher.ts#invokeTool`
  and `invokeToolCore` guard order (`source-verified`).
- Every handler returns a replacement `FarmState` — the dispatcher commits it after
  validation and idempotency checks (`source-verified`).
- `runTick` advances the phase clock and runs the systems list, then asserts invariants
  (`src/farmbench/engine/tick.ts#runTick`) (`source-verified`).

Verdict: **pass** (source-verified).
