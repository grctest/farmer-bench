# Stage 3 — Arbitration

## Intended behaviour

The scheduler ranks work orders deterministically across enterprises and queues losers with an actionable resume path.

## Trace

1. **Exposed** — `source-verified`.
   - Work creation tools: `plant_field`, `harvest_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `terminate_field`, `create_*_work_order`, plus `manage_herd_work` (muster anchor).
   - Lifecycle: `activate_work_order` (`src/farmbench/tools/registry/scheduler.ts:393`), `pause_work_order` (:462), `cancel_work_order` (:508), `reorder_work_order` (:556), `get_work_order_resume` (:1181), `set_resume_conditions` (:1255), `resume_work_order` (:1317), `get_night_resume_plan` (:1486).
   - Read tool: `get_action_capacity` reports queue depth and paused orders.

2. **Registration and availability predicate** — `source-verified`.
   - All work-order lifecycle tools are registered once in `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `availableToolsForState` gates them by phase and domain (`livestock`, `farm`, etc.) only.

3. **Executed** — `source-verified` (static).
   - `sortWorkOrders` (`src/farmbench/engine/scheduler/work-orders.ts:1595`) sorts first by `priority` (descending), then by absolute due day, then `createdTick`, then id. Within one priority it buckets by `enterpriseId ?? fieldId` and emits **round-robin across enterprises**.
   - `selectNextQueuedOrder` (`work-orders.ts:1767`) uses the same order, but if any queued order has waited `STARVATION_WAIT_TICKS = 40` ticks it promotes the longest-waiting queued order first, so a continuously fed high-priority class cannot starve another enterprise.
   - `preemptForHigherPriority` (`work-orders.ts:1682`) pauses an active lower-priority order that holds the incoming order's machine or operator and requeues it with `stale: true`.
   - `createSchedulerSystem` calls `runScheduler`; the active loop uses `sortWorkOrders` and then `orderSquadSlotClaims` (`work-orders.ts`/`scheduler/index.ts:817`) when more than one squad is present; the queued loop repeatedly calls `selectNextQueuedOrder`.
   - Losers are queued with `queueWorkOrder(order, 'phase_capacity')` (`scheduler/index.ts:845`, `:850` during the active pass, and `registry-work-order-activation.ts:1162` when activation finds the crew saturated).

4. **Determinism** — `source-verified`.
   - `compareWorkOrderUrgency` uses only `priority`, `absoluteDueDay`, `createdTick` and lexicographic `id`; no RNG is consulted. Round-robin enterprise order is insertion order of first appearance in the priority bucket, which itself is ordered by the comparator.

5. **Enterprise coverage gap** — `source-verified`.
   - `createWorkOrder` defaults `enterpriseId` to `fieldId` (`work-orders.ts:639`) and **no public crop/greenhouse work-order tool sets `enterpriseId`** (`registry-work-orders.ts` only calls `createWorkOrder({...})` without it). Only `src/farmbench/engine/herd-work.ts:348` passes an explicit `enterpriseId: herd.id`; `automation.ts:712` and `animal-enterprises.ts:873` also omit it.
   - Therefore, for the chosen three-enterprise strategy on one field `F-001`, greenhouse work orders and crop work orders land in the **same** `F-001` bucket and do not receive cross-enterprise round-robin, while a dairy muster gets its own bucket (`herd.id`) → **TESC-05**.

6. **Recovery path** — `source-verified`.
   - A queued order is attempted again on every scheduler tick by the queued loop in `runScheduler`; it dispatches when a machine, operator and crew hours are free.
   - Paused orders (weather/operator/zone) carry `pausedDay`/`pausedKind`; `autoResumePlan`/`autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:658`) re-checks the closed-window, operator and gate rules. `AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_AUTO_CANCEL_DAYS = 21`, `OVERDUE_BUMP_CAP = 7`, `MACHINE_HOLD_DAYS = 5`.
   - `resume_work_order` rebinds the operator and re-validates availability/qualification; unavailable hands are refused with `OPERATOR_EXHAUSTED` and the order stays paused for another worker.

7. **Observable / settled** — `source-verified`.
   - `get_action_capacity` exposes `queued`, `active`, `pausedWeather`, `pausedOrders` with `predictedClearTick`, `resumeTelemetry`, and `ownerStatus`. `get_work_order_resume` and `get_night_resume_plan` expose the decision path.
   - Queue state is persisted on `state.workOrders`; `assertCoverageInvariants` and `assertStateInvariants` validate work-order state.

8. **Repeatable / economical** — not established (no runtime probe).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Priority/due/createdTick/id comparator is deterministic | `source-verified` | `work-orders.ts#compareWorkOrderUrgency`, `#sortWorkOrders` |
| Round-robin fairness is keyed by `enterpriseId ?? fieldId` | `source-verified` | `work-orders.ts:1614` |
| 40-tick starvation guard promotes longest waiter | `source-verified` | `work-orders.ts:1758` (`STARVATION_WAIT_TICKS`), `#selectNextQueuedOrder` |
| Higher-priority preemption requeues the displaced order | `source-verified` | `work-orders.ts#preemptForHigherPriority` |
| Losers queue with `phase_capacity` and are retried on the next tick | `source-verified` | `scheduler/index.ts:845`, `:850`; `registry-work-order-activation.ts:1162` |
| Resume/recovery path exists and is re-validated | `source-verified` | `carry-over.ts#autoResumeDecision`, `carry-over.ts#AUTO_CANCEL_PAUSED_DAYS`, `scheduler.ts#resume_work_order` |
| No public work-order tool sets `enterpriseId` (TESC-05) | `source-verified` | `registry-work-orders.ts:1311` (`createWorkOrder` call without `enterpriseId`), `work-orders.ts:639` |
| Herd muster is the only creation path that sets `enterpriseId` | `source-verified` | `engine/herd-work.ts:348` |
| A three-enterprise queue actually interleaves at runtime | not established | no runtime probe |

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass (activation + queue + resume tools offered) |
| Executed | Not runtime-probed; source shows deterministic ranking and queueing |
| Effective | Partial — fairness is per `enterpriseId ?? fieldId`; same-field enterprises collapse (TESC-05); herd musters bypass scheduler dispatch |
| Observable / recoverable | Pass (queue readouts, resume tools, enabling tools) |
| Settled / durable | Pass (workOrders persisted, invariants checked) |
| Repeatable / economical | Not established |

