# Continuity path

Fixed scenario for `prompts/testing_prompts/04-worker-illness-reassignment-farmer.md`:

- Seed `271`, `configId: "standard"`, opening `buildStartingState(catalog)` (year 0, day 1, morning, no workers, field `F-001`).
- Horizon: Night ticks at `clockAtTick(3)` (day 1), `clockAtTick(7)` (day 2), `clockAtTick(11)` (day 3).
- Probe: `/tmp/probe_final.ts` (and `/tmp/probe_sched.ts` for the scheduler path). Runtime probe, no live model provider, no season.

## 1. Illness onset

**Public action and schema.** No tool starts an illness directly. It is a seeded Night-pass consequence reached through the clock advance (`end_phase`/`advance_one_day`). The persisted field is `WorkerState.illness = { daysRemaining: number }` (`src/farmbench/engine/labor.ts:96-97`).

**Night caller.** `createStandardSystems` registers the scheduler before the labor system (`src/farmbench/engine/systems.ts:240,272`), so the illness roll in the Night labor pass becomes visible to the following tick's dispatch. The labor pass skips the owner (`src/farmbench/engine/labor-system.ts:734`), so owner illness is never modeled.

**Roll.** `rollWorkerIllness` (`src/farmbench/engine/labor-system.ts:345`) is called only when `isNight`, the hand is employed and non-owner, and has no injury or existing illness (`labor-system.ts:896-904`). It draws `uniform(seed, 'labor', day, rngPhaseCoordinate(yearIndex, 'night', 'worker-illness', worker.id), 0)` and accepts the draw when it is `< WORKER_ILLNESS_DAILY_RISK = 0.003`. Duration is `WORKER_ILLNESS_MIN_DAYS (2) + floor(durationDraw * WORKER_ILLNESS_DURATION_DAYS (3))`, i.e. 2–4 days (`labor-system.ts:340-375`).

**Persisted state and observation.** The roll stamps `worker.illness` and pushes the notice `NOTICE-ILLNESS-<worker>-<yearIndex>-<day>` with code `WORKER_ILLNESS` (`labor-system.ts:905-913`). `buildObservation` exposes the illness on `readiness.crew[].illness` (`src/farmbench/engine/observe-views.ts:7231`).

**Wage / ledger.** An ill hand is booked with `hoursWorked = 0`, so `updateWorkerDay` (`src/farmbench/engine/labor.ts:178`) accrues no wages for the day; `settleWorkerPay` (`labor.ts:402`) still settles any pay already accrued. Unlike injury, illness pushes no workers-comp claim and posts no ledger entry (`src/farmbench/engine/labor-system.ts:1040-1095` comp claims are built only from `rolledInjury`).

**Runtime probe (`source-verified` + `runtime-probed`).**
- Seed `271`, day 1 Night: `W-F1.illness = { daysRemaining: 2 }`; re-running the identical Night produced the same `{ daysRemaining: 2 }`.
- Notice id `NOTICE-ILLNESS-W-F1-0-1` (code `WORKER_ILLNESS`).
- `payAccruedCents = 0`, `wagesPayableCents = 0`, `lastSettledPayCents = 0`.
- Negative controls: seeds `1`, `2`, `42` and `worker-illness` produced no illness; a morning-phase pass at seed `271` produced no illness.

## 2. Availability

**Gate.** `workerAvailable` (`src/farmbench/engine/labor.ts:518`) requires `employed`, no injury, no illness, no approved time off (`timeOffDays <= 0`), `fatigue < 90`, and requested hours `<= shiftHours * 1.5`. `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:275`) calls `workerAvailable` at `index.ts:309`, so the scheduler refuses to bind or re-bind an ill hand. `availableOperatorIds` filters the same way (`scheduler/index.ts:2027`), `capacityResourcesForState` excludes ill hands from `bindableCrew` (`src/farmbench/engine/scheduler/capacity.ts:397-402`), and the scheduler pauses an already-bound order whose hand becomes injured/ill/fatigued (`scheduler/index.ts:878-905`).

**Other assignment surfaces.** `activate_work_order` refuses an ill hand (`src/farmbench/tools/registry-work-order-activation.ts:383`), `assign_task` refuses an ill hand with `OPERATOR_EXHAUSTED` and reason `worker is ill` (`src/farmbench/tools/registry/labor.ts:1198`), and standing-duty/spray-duty assignment uses `workerAvailable` (`src/farmbench/engine/workforce.ts:370,533`).

**Bound and persisted duration.** `assertLabourWorkers` (`src/farmbench/engine/state/invariants-foundation.ts:406`) validates `illness.daysRemaining` as an integer in 1..4 (`invariants-foundation.ts:442-446`). The live roll produces 2–4 and the Night decrement can store 1 before clearing.

**Runtime probe (`source-verified` + `runtime-probed`).**
- `workerAvailable(W-F1, 8) === false` and `operatorQualifiedForOperation(state, 'W-F1', 'verify_field') === false`.
- `buildObservation(state).readiness.crew` contains `illness: { daysRemaining: 2 }` for `W-F1`.
- A forged `illness: { daysRemaining: 5 }` makes `assertStateInvariants` throw `labour worker W-F1 is invalid`.

## 3. Reassignment

**Public action.** `delegate_work_order` is registered at order 120, phase `M/A/E`, in `src/farmbench/tools/registry/delegation.ts:279-330`. Its schema accepts `workOrderId`/`work_order_id`, `workerId`/`worker_id`, and optional `managerId`/`manager_id`. The handler calls `delegateWorkOrder` (`src/farmbench/engine/delegation.ts:845`) and passes `operatorQualifiedForOperation` as the `isQualified` callback.

**Handler gate.** `delegateWorkOrder` rejects an ill hand with `{ ok: false, code: 'OPERATOR_EXHAUSTED' }` at `delegation.ts:880-886`, before copying or mutating `workOrders`. On success it writes the same order record with the new `operatorId` (a `proposed` order becomes `queued`), preserves the order id and operation, and pushes a `WORK_ORDER_DELEGATED` notice plus a `work_order_delegated` operations-log entry (`delegation.ts:904-936`). The scheduler's own dispatch branch emits `WORK_ORDER_REASSIGNED` if a delegated operator is unavailable and another qualified operator is chosen (`scheduler/index.ts:1421-1436`); `reserveWorkOrder`/`activateWorkOrder` keep one order record. `resume_work_order` re-applies `operatorQualifiedForOperation` and refuses an ill operator with `OPERATOR_EXHAUSTED` (`src/farmbench/tools/registry/scheduler.ts:1383`).

**Runtime probe (`source-verified` + `runtime-probed`).**
- Tool `delegate_work_order` with ill `W-F1`: `OPERATOR_EXHAUSTED`; order stayed `{ id: "WO-ILL", operatorId: null, status: "queued" }` and the returned state was the identical reference (`unchanged true`).
- Tool `delegate_work_order` with qualified `W-H`: `OK`; order became `{ id: "WO-ILL", operatorId: "W-H", status: "queued" }` with notice `NOTICE-DELEGATED-WO-WO-ILL`.
- Scheduler pass with `WO-ILL` delegated to ill `W-F1`: emitted `WORK_ORDER_REASSIGNED` and bound another qualified operator; `workOrders.length === 1`.
- `resume_work_order` on a paused order with ill operator `W-F1`: `OPERATOR_EXHAUSTED`, order unchanged.

## 4. Recovery

**Night caller.** In the Night labor pass, an existing illness is decremented first (`labor-system.ts:757-763`): `daysRemaining - 1`, cleared when `<= 0`. The same decrement runs inside the approved-leave branch, so leave does not freeze an illness. The cleared field is omitted from the returned worker (`labor-system.ts:989`). There is no `WORKER_RECOVERED` notice.

**Runtime probe (`source-verified` + `runtime-probed`).** Starting from `daysRemaining: 2` after the onset Night, subsequent Nights produced `daysSeen [2, 1]`, then `illness === undefined`; `workerAvailable(W-F1, 8) === true` and `operatorQualifiedForOperation(..., 'verify_field') === true`.

## 5. Observation and invariants

**Notices.** `WORKER_ILLNESS` is a high-severity notice code (`src/farmbench/engine/observe-alerts.ts:5756`). The alert-to-tool map maps it to `rest_worker` (`observe-alerts.ts:5700`); this is misleading for illness (see findings).

**Worker status.** `buildObservation` (`src/farmbench/engine/observe.ts:5509`) publishes the surviving illness on the crew entry (`observe-views.ts:7231`). The `delegate_work_order` tool returns `OPERATOR_EXHAUSTED` plus `enablingTool: 'rest_worker'` and does not echo the order's unchanged state in an error response.

**State validation.** `assertStateInvariants` → `assertLabourWorkers` enforces the 1..4 illness bound (`invariants-foundation.ts:442-446`). `assertStateInvariants` was called on the onset state, the reassignment state, and the recovered state; all passed.

**Wage/ledger summary.** Illness has no ledger posting of its own; remaining wages are the ordinary `settleWorkerPay` settlement of hours accrued before the absence. No comp claim arises from illness.

## Probe summary

| Step | Probe | Outcome |
|---|---|---|
| 1 | Seed 271 Night; repeat | `daysRemaining: 2` both times; `WORKER_ILLNESS` notice |
| 2 | `workerAvailable` / `operatorQualifiedForOperation` / invariants | unavailable, refused, duration bounded |
| 3 | `delegate_work_order` ill then healthy; scheduler pass | refusal + unchanged order; `W-H` assigned; `WORK_ORDER_REASSIGNED`, one order |
| 4 | Night ticks 7 and 11 | `daysSeen [2, 1]`, cleared, available |
| 5 | `buildObservation`, `assertStateInvariants` | illness observed; invariants pass on all states |

