# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

This stage checks that availability failures remove the driver while loads stay queued/reassignable, and that each gate failure rejects specifically without losing inventory or minting cash and without crashing the harness.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| No-show removes availability (chores/duties) | source-verified | `engine/task-assignments.ts:393-401,478-516,760-787`; `engine/workforce.ts:321-399` | Pass |
| No-show affects haul work orders | source-verified | `engine/scheduler/index.ts:513-547,755-778` | **Fail — LOG-007** |
| Injury gates out driver | source-verified | `engine/labor.ts:190-198`; `tools/registry-work-order-activation.ts:206-215` | Pass |
| Quit leaves load reassignable | source-verified | `engine/scheduler/index.ts:840-851`; `engine/delegation.ts#WORK_ORDER_REASSIGNED` | Pass |
| Failed review recoverable (chores) | source-verified | `engine/delegation.ts:191-234`; `engine/labor.ts:156-165` | Pass |
| CDL failure rejects specifically | source-verified | `tools/registry-work-order-activation.ts:297-309` (`REGULATORY_BLOCK`) | Pass at activation; **Fail in `haul_load` — LOG-004** |
| Overload / frost axle / empty fuel / queue timeout reject specifically | source-verified | `engine/elevator.ts`, `engine/machinery.ts`, `tools/registry/logistics.ts:1067-1080` | **Partial — LOG-001** (no weight codes); fuel/queue Pass |
| No harness crash | source-verified | `engine/labor-system.ts:119,227-247`; `engine/machinery-system.ts:241-258`; typed errors via `core/errors.ts` | Pass (source-level guards) |

## Full trace

**Public tool/action + exact schema.** `assign_task` (no-show), `train_worker`/`manage_workforce` (injury review), `fire_worker`, `verify_task`, `activate_work_order`, `haul_load`, `settle_elevator`, `refuel`, `schedule_delivery`. Schemas cover `workerId`, `kind`, `taskId`, `outcome`, `id`, `machineId`, `operatorId`, `distanceKm`, `lotId`, `bushels`, `litres` (source-verified).

**Registration / availability.** All single registrations. `assign_task` available only once an employed worker exists (`tools/registry/labor.ts:732-734`).

**Handler.** `planChore` rolls attendance via `rollTaskAttendance` (seed-addressed `labour.reliability` stream) and returns a zero-hours/no-pay plan on `no_show` (`engine/task-assignments.ts:760-787`). `rollInjury` and quit rolls run at Night (`engine/labor-system.ts:777-846`). `verifyTask` rejects terminal/foreign tasks with specific codes (`engine/delegation.ts:200-220`). `activateOperationWorkOrder` returns specific codes: `REGULATORY_BLOCK`, `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED`, `NO_OPERATOR`, `MACHINE_OUT_OF_SERVICE`, `SAFETY_BLOCK`, `LABEL_VIOLATION`, `VALIDATION_ERROR`.

**Engine mutation.** Failure paths are non-destructive in chore/fuel/queue systems: no-show plan mints no pay (`engine/task-assignments.ts:768-787`), dry tank pauses the work order with `machine refuel — tank dry` (`engine/machinery-system.ts:276-288`), deferred elevator throughput returns `DELIVERY_DEFERRED` and keeps the lot (`tools/registry/logistics.ts:1067-1080`). **In `haul_load`**, however, an activation rejection still consumes the booking and posts freight (`tools/registry/logistics.ts:717-804`; LOG-004). There is no overload/frost/GVW rejection at all (LOG-001), and no-show is never applied to work-order dispatch (LOG-007).

**Scheduler / Night caller.** `runScheduler` pauses orders whose bound operator is exhausted or no longer qualified (`engine/scheduler/index.ts:481-547`), reassigns delegated work (`840-851`), auto-cancels stale paused orders after `AUTO_CANCEL_PAUSED_DAYS` (`engine/scheduler/index.ts:1364-1387`), and re-validates resume gates (`engine/scheduler/carry-over.ts#autoResumeDecision`).

**Persisted state + invariants.** `TaskAssignmentState.status` ∈ `accepted|done|verified|failed|refused` (`engine/state/foundation-seams.ts`), `WorkOrderState.pausedReason`, `MachineState.fuelTankL`, `state.scheduled` bookings, `state.inventory` lots — all validated at tick boundaries. `classifyToolError` (`core/errors.ts`) maps thrown `ToolInputError` to `VALIDATION_ERROR` with `harness:false`; raw `RangeError`/`TypeError` remain harness faults but are bounded.

**Observation / alert.** Notices: `WORKER_NO_SHOW`/`DUTY_NO_SHOW`, `WORKER_INJURY`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED`, `FUEL_RESERVE_LOW`, `DELIVERY_DEFERRED`, `WORK_ORDER_PAUSED`, `STALE_PAUSED_ORDER` — each with actionable enabling tools where applicable.

**Ledger / NAV settlement.** Chore no-show mints no pay; dry tank/deferred delivery do not mint cash. Freight on rejected activation is an **unwanted cash debit** (LOG-004), not a mint; no weight fine exists.

## Gate assessment

Exposed Pass · Reachable Pass · Executed **Partial (LOG-004)** · Effective **Partial (LOG-001, LOG-007)** · Observable Pass · Settled **Partial (LOG-004)** · Repeatable Not re-probed.

**Stage verdict: Partially functional.** Most failure paths fail safely with specific codes and notices; rejected hauls and missing weight gates are the material gaps. No harness crash was found by source inspection.
