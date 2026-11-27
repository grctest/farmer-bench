# Stage 3 — Preemption

## Question

Does `preemptForHigherPriority` pause a lower-priority active order on the same machine, release the machine, mark the order stale, and leave a working resume path?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop:33-35` — "the scheduler ... supports preemption" and `preemptForHigherPriority` "lets urgent work take resources." Source JSDoc (`work-orders.ts:1152-1157`) adds that preempted orders pause with the machine released and are marked stale "so resuming them follows the same free-machine path as hold expiry," while operator pauses never auto-resume. `lat.md/tools.md#Observations:25` promises a `paused_operator` recovery alert for machine breakdowns.

## What works

- The pause itself is correct and live. `preemptForHigherPriority:1158-1194` matches only `active` orders on the same non-null machine with strictly lower priority (lines 1172-1178), then writes `status: 'paused_operator'`, `machineId: null`, `operatorId: null`, `stale: true`, and a reason naming the incoming order (1181-1191). Probe `C_PREEMPT` returned `ids=["LOW"] status=paused_operator machine=null operator=null stale=true reason="preempted by higher-priority order HIGH"`.
- It is reachable in the scheduler: `index.ts#preemptQueuedOrder:702-738` calls it at line 723 when a queued order cannot get a free machine/operator; caller `index.ts:584` is inside `runScheduler` on the canonical tick. An incoming order with `machineId === null` is a no-op (line 1167-1169).

## What is broken or missing for an AI agent

- **The preempted order cannot be resumed by any path (F1).** The transition table `ALLOWED['paused_operator'] = ['active','cancelled','failed']` (work-orders.ts:337) forbids re-binding via `reserveWorkOrder:471`; `resumeWorkOrder:553-578` rejects a null machine (probe: `cannot resume a work order without a machine`); `activateWorkOrder:486-504` requires both bindings.
- The two scheduler recovery loops skip it: binding handover at `index.ts:766-790` filters only weather/zone-blocked pauses; operator recovery at `index.ts:853-861` requires `pausedReason === 'machine breakdown'`. The only rebinding helper, `carry-over.ts#reassignStaleMachine:193-204`, has its sole caller at `index.ts:787` behind that filter.
- The tool path fails too: `registry-work-order-activation.ts#activateOperationWorkOrder:727-734` calls `resumeWorkOrder(order, …)` on the stored null machine, ignoring the validated `machine_id` argument; probe `J_TOOL_RECOVER code=VALIDATION_ERROR reason="cannot resume a work order without a machine"`.
- No observation alert names a recovery tool for a preemption pause: `buildObservation:1618+` names `activate_work_order` for proposed/breakdown pauses but nothing for `preempted by …`.

## Fix

Route preemption releases through `queueWorkOrder` so normal dispatch reconsiders them, or add `paused_operator && stale` to the `index.ts:766-790` handover loop plus `paused_operator → reserved` to `ALLOWED`; make `activateOperationWorkOrder:727-734` re-bind with the supplied `machine_id` first. Add a `--seed 1` regression test that a preempted order re-dispatches and that the tool recovers it. Full detail in findings F1.

## Evidence citations

`lat.md/scheduler.md#Scheduling loop:33-35`, `lat.md/tools.md#Observations:25`; `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1158-1194`, `#ALLOWED:324-343`, `#resumeWorkOrder:553-578`, `#activateWorkOrder:486-504`; live callers `src/farmbench/engine/scheduler/index.ts:584,702-738,766-790,853-861`, `registry-work-order-activation.ts:60-809`; probes `C_PREEMPT`, `C_RESUME_*`, `J_TOOL_RECOVER`. Finding F1.
