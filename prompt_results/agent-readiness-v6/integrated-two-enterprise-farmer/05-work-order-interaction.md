# 05 — Work-order interaction

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Horizon: 365-day attempt.

## Shared scheduler path

- Canonical tick order is `clock → climate → events → scheduler → agronomy → livestock → apiary → aquaculture → machinery → labor → markets → supplyShocks → competitors → finance → scoring → observation` (`CANONICAL_SYSTEM_ORDER`, `runTick`). `createStandardSystems` assembles the scheduler before agronomy and includes livestock/apiary systems when the run supplies animals/apiary catalogs.
- `runScheduler` derives effective state capacity (crew from employed hands, serviceable machines minus grounded, truck fleet, night lights, fatigue/slip/overhead reserves), resumes weather-paused orders when conditions clear, sorts active orders, dispatches queued orders, and preempts where a higher-priority order or squad rotation requires it.
- `sortWorkOrders` orders by descending priority, then round-robins across enterprises (`enterpriseId ?? fieldId`) within a priority bucket, so a crop work order and livestock/forage work order in the same bucket cannot permanently starve one another.
- `capacityResourcesForState` is the single capacity authority; `preemptForHigherPriority` queues a lower-priority holder and records the reason; `autoResumeDecision` can hold, resume, or auto-cancel a paused order after the auto-cancel threshold. Pause status, operator pauses and weather pauses are separate paths.
- `get_action_capacity` exposes queued/active/paused counts and `pausedOrders`, with a `predictedClearTick` per paused order.

## Evidence matrix — work-order interaction

| Requirement | Finding | Evidence class | Exact source |
|---|---|---|---|
| Competing orders | `plant_field` (order 11), `harvest_field`, and `manage_forage schedule` all create work orders through `createOperationWorkOrder`; `manage_forage` operations are `mow_forage`/`rake_forage`/`bale_forage` and reject a harvest/mow conflict with `PRECONDITION_FAILED` | source-verified | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Capacity authority | `runScheduler` starts from `capacityResourcesForState`; `get_action_capacity` uses the same authority | source-verified + runtime-probed | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Priority / preemption | `sortWorkOrders` priority + enterprise round-robin; `selectNextQueuedOrder`; `preemptForHigherPriority` + `queuePreemptedHolder`; the scheduler rechecks capability/qualification before binding | source-verified | `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`; `#selectNextQueuedOrder`; `#preemptForHigherPriority`; `src/farmbench/engine/scheduler/index.ts` |
| Pause / resume / auto-cancel | `autoResumeDecision` holds on closed weather windows, returns cancellation after the auto-cancel threshold, and never auto-resumes an operator pause; `activate_work_order` resumes a paused order through the same decision | source-verified | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` |
| Runtime activation path | Probe: `plant_field` created `WO-001` (`queued`, `queuedReason: "phase_capacity"`); `activate_work_order` returned `OK alreadyScheduled: true` and did not bind. After one `advance_one_day`, the order was still queued and no crop stand existed. This is F19-03. | runtime-probed | `probes/probe-19-beecrop-loop.seed1.log`; `probes/probe-19-activation-diagnostic.seed1.log` |
| Recovery path found in diagnostic | With an explicit `machine_id` (power unit), `attachmentId` (planter), and `operator`, `activate_work_order` binds and activates an order that is in `proposed` status. The probe diagnostic bound `row_crop_tractor_150` + `planter_8row` + `W-owner` and got `OK` with `status: "active"`. | runtime-probed | `probes/probe-19-activation-diagnostic.seed1.log` |
| Enterprise starvation guard | Apiary direct-charge chores do not bind crew slots (they use `APIARY_CHORE_PHASE_CAP` and one-shot overtime); crop orders use the shared crew/machine/truck capacity, so apiary chores cannot consume the crop slot in the capacity readout | runtime-probed + source-verified | `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount`; `src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Carry-over / year boundary | `absoluteDueDay` and `overdue` anchor due dates across year rollover; the scheduler's paused-order cap is stable over the 365-day horizon | source-verified | `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay`; `#isOverdue`; `src/farmbench/engine/scheduler/carry-over.ts` |

## Interaction outcome

The scheduler and capacity model are source-verified and the capacity readout is runtime-probed. The primary blocking interaction is F19-03: the scheduler's own auto-binding for a plant order cannot pair a power unit with a planter implement, so it queues; the queue then cannot be rescued through `activate_work_order` because the queued status hits the `alreadyScheduled` guard. This leaves the crop enterprise's plant work stranded until the auto-cancel cap unless the agent finds the proposed-order workaround.

## Gate verdict

- Priority/preemption/queue mechanics: **source-verified**.
- Runtime activation of a queued order: **failed** (F19-03).
- Starvation of one enterprise by the other: no capacity-starvation path found for apiary chores; machine/crew contention is handled by the shared scheduler.
