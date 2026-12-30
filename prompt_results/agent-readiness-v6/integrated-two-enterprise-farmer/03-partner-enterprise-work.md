# 03 — Partner enterprise work

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Horizon: 365-day attempt.

Partner work for the bees + crop persona is the crop enterprise on `F-001` (order canola seed, plant, protect, harvest) plus the apiary chores that keep the colony productive. The cattle alternative is covered in the final subsection.

## Crop work trace

- `order_input` (order 51, `inputs`, phase `M/A/E`) orders catalog-priced input with next-morning delivery (`dueDay` / `dueYearIndex` / `etaTick`). The seed lot arrives onto `state.inventory` at the delivery tick. The probe requested 220 lb of `seed-canola`; the supplier returned `PARTIAL_FILL` (198 of 220 lb) and the agent must use the fulfilled quantity for `seed_units`.
- `plant_field` (order 11, `field_work`, phase `*`) validates the field, crop, window, frost gate, soil seedbed, rotation, seed inventory and then creates a `plant_crop` work order through `createPlantingWorkOrder` → `createOperationWorkOrder`. Completion is settled by the scheduler and crop completion; seed is only consumed once the order holds a bound machine/operator slot.
- `get_action_capacity` (order 9, `scheduler`, phase `*`) returns `windowHours`, crew/crew-hours, machines, trucks, reserve hours, and both direct-charge chore caps. In the probe it reported `crew: 1`, `machines: 10`, `availableCrewHours: 5.661`.
- `activate_work_order` (order 12, `scheduler`, phase `M/A/E`) binds an owned machine and operator to a proposed or paused order. **This is where the queued-order defect appears** (F19-03, below).
- Spray, harvest and other crop work share the same `createOperationWorkOrder` and scheduler capacity. The `harvest_field` tool (`field_work`) builds `harvest_crop` orders, enforces frosting/trafficability/header gates and settles via `applyCropWorkOrderCompletion`.

## Apiary partner work

- `manage_bees action=feed` consumes a `sugar-syrup` lot and adds `syrupReserveKg`; `action=water` charges `colonyWaterHaulCostCents(quantityL)` and updates `colony.waterL`; `action=treat` sets `miteTreatment` and `honeyWithdrawalUntilTick`. These are direct-charge apiary chores counted against the 8-chore per-phase cap (`APIARY_CHORE_PHASE_CAP`), not worker slots.
- `get_action_capacity` explicitly marks apiary chores as direct-charge (`apiaryChoreCapacity.directCharge: true`), so apiary chores do not starve crop crew slots in the capacity model; the crop orders and herd work consume the crew/machine slots.

## Evidence matrix — partner work

| Requirement | Finding | Evidence class | Exact source |
|---|---|---|---|
| Input purchase + delivery | Probe: `order_input seed-canola 220` returned `PARTIAL_FILL` (198 lb), delivery scheduled on the next morning; after `advance_one_day` the seed lot `L-PO-000003` was in inventory | runtime-probed | `probes/probe-19-beecrop-loop.seed1.log`; `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` |
| Work-order creation | Probe: `plant_field` created `WO-001` (`operation: "plant"`, `status: "queued"`, `queuedReason: "phase_capacity"`). The handler validated seed inventory and produced a zoned (Z-01/Z-02) 40-acre effect | runtime-probed | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Shared capacity | `get_action_capacity` returned window/crew/machine/truck capacity, overhead reserve and direct-charge chore caps; `capacityResourcesForState` derives the same set the scheduler uses | runtime-probed + source-verified | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Qualification / binding | Probe: `activate_work_order` on the queued order returned `OK alreadyScheduled: true` and did not bind a machine/operator. Diagnostic: `activate_work_order` with `machine_id: row_crop_tractor_150`, `attachmentId: planter_8row`, `operator: W-owner` on a *proposed* order returned `OK` and bound the power unit + implement. | runtime-probed | `probes/probe-19-beecrop-loop.seed1.log`; `probes/probe-19-activation-diagnostic.seed1.log`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` |
| Auto-binding gap | `bindRunnableCropWorkOrder` has special implement-pairing loops only for harvest (header) and spray; the plant path falls through to unpaired machine ids and finally `queueWorkOrder(order, 'phase_capacity')`. This is the root cause of F19-03. | source-verified + runtime-probed | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (lines 477–510); `probes/probe-19-activation-diagnostic.seed1.log` |
| Scheduler interaction | `runScheduler` runs `selectNextQueuedOrder`, checks capability/operator qualification, and can preempt lower-priority active orders. `get_action_capacity` reports queued/active/paused counts | source-verified | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder` |
| Apiary chores do not consume crew slots | `apiaryChoreCapacity.directCharge: true` confirms the store; `withApiaryChoreCount` enforces the 8-chore phase cap and posts overtime once | runtime-probed + source-verified | `probes/probe-19-beecrop-loop.seed1.log`; `src/farmbench/tools/livestock/registry-livestock-bees.ts` (`withApiaryChoreCount`); `src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP` |
| Livestock work (alternate) | `manage_livestock` (order 81) `action=feed` routes to the real feed handlers; `mix_tmr` (order 51.1) requires a serviceable TMR mixer and lot quantities. `evaluateRation` is the completeness authority. | source-verified | `src/farmbench/tools/livestock/livestock.ts`; `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`; `src/farmbench/engine/livestock-ration.ts#evaluateRation`; `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` |
| Invariants / observations | Every successful tool mutation passes `assertStateInvariants`; state kept both `B-001` and the crop work order with no invariant failure | runtime-probed + source-verified | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

## What the probe showed (and did not)

- Seed purchase and delivery worked exactly as documented, including the partial-fill limitation and next-morning arrival.
- The no-argument plant call returned `QUEUED` and `PLANT_ACTIVATE` returned `alreadyScheduled: true`; after one `advance_one_day`, the order was still queued and no crop stand existed. **F19-03** blocks the advertised no-argument path.
- A workaround was demonstrated in the diagnostic: create the order with explicit machine + attachment + operator and, if it remains proposed, activate it with the same binding; that activated `WO-001` with `row_crop_tractor_150`, `planter_8row`, and `W-owner`. This workaround is not discoverable from the tool's stated "auto-bind or queue" contract.
- Flowering, spraying, harvest and livestock feeding were not runtime-probed; their handlers and scheduler interactions are source-verified.

## Gate verdict

- Exposed: **yes**.
- Reachable: **partially** — the seed and order path works, but the documented no-argument plant path stalls in `queued` (F19-03).
- Executed: **yes** for ordering/establishment; planting execution blocked on the documented path.
- Qualification: machine capability/attachment pairing is a real gate; the diagnostic bound the right power unit + implement.
- Capacity starvation: direct-charge apiary chores do not consume crew slots; crop orders check the shared crew/machine/truck capacity.
