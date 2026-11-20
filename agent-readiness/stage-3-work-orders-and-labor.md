# Stage 3 — Work orders, scheduling, and labor delegation

**Agent goal:** convert resources into scheduled work that actually completes: plant, spray, fertilize, irrigate, harvest — and use hired hands where useful.

Intent: `lat.md/scheduler.md` (work orders, capacity, scheduling loop, carry-over, supervisor hierarchy), `lat.md/tool-domains.md#Work-order tools`, `lat.md/machinery-labor.md` (machinery wear, labor, performance), `lat.md/tools.md#Dispatcher sessions`.

## The two gates every field action must pass

1. **Activation binding.** `plant_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `harvest_field`, `terminate_crop` create work orders. Passing **both** `machine_id` and `operator` activates them; otherwise they stay `proposed` and the scheduler never runs them (`src/farmbench/tools/registry/field-work.ts:78, 91, 104`; `lat.md/tool-domains.md:29` describes the `enablingTool: activate_work_order` annotation).

   Verified:
   - `plant_field({field_id, crop, seed_units})` → `status: "proposed"`, `machineId: null`, `operatorId: null`.
   - `activate_work_order({id, machineId:'row_crop_tractor_150', operatorId:'W-owner'})` → `status: "active"`.
   - `plant_field({..., machine_id:'row_crop_tractor_150', operator:'W-owner'})` → `status: "active"` directly.

2. **Machine condition.** An active order pauses on machine breakdown. Operator `'W-owner'` is the seeded owner and remains the practical operator all season; hiring does not replace it.

## What works

- Work-order progress → completion → settlement is real: `advanceWorkOrder` and `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:779-797, 828-886, 1028-1041`), then `applyCropWorkOrderCompletion` writes crop state (`src/farmbench/engine/scheduler/index.ts:1071-1102`). Verified: a planted 40-acre order reached 83% in one day before breaking.
- Queued orders are auto-promoted into free slots; certification, daylight, truck-slot, and fatigue rules are enforced (`src/farmbench/engine/scheduler/index.ts:293-440, 444-598`; `lat.md/scheduler.md#Scheduling loop`).
- Coverage masks and zone commits work as documented (`lat.md/scheduler.md#Coverage and zones`).
- Supervisor hierarchy is real: owner-only start, foreman tree, span-of-control, cycle rejection, night fail-closed (`src/farmbench/engine/delegation.ts:45-52, 67-70, 87-152, 230`; `lat.md/scheduler.md#Supervisor hierarchy`). `assign_task`, `assign_report`, `verify_task`, `delegate_work_order`, and the blocker/clarify/refuse/reinstruct tools are all gated on an employed worker and dispatch to real engine functions (`src/farmbench/tools/registry/delegation.ts:24-291`; `src/farmbench/tools/registry/labor.ts:466+`).
- Verified `assign_task` created `TASK-0-1-1` with real hours, pay, instruction quality and attendance roll.

## Design traps an agent must handle (F4)

| Trap | Code evidence | Agent consequence |
|---|---|---|
| Machine breakdown → `paused_operator` / `machine breakdown` | `src/farmbench/engine/scheduler/index.ts:349-368` | Order stops progressing. |
| Operator pauses are **never** auto-resumed | `src/farmbench/engine/scheduler/carry-over.ts:359-364`; weather auto-resume only covers `paused_weather`/`paused_zone_blocked` (`index.ts:681-790`) | The agent must manually repair + reactivate. I confirmed the order stayed at 83% for 3 days with no intervention. |
| Paused orders auto-cancel at 21 days | `carry-over.ts:20, 343-347` | Miss the repair and the crop operation is simply lost — a direct path to an unprofitable year. |
| The prompt does not mention breakdowns or reactivation | `src/farmbench/providers/prompt.ts:86-123` | A model has no cue to poll work orders and repair. |

The known-working driver handles all of this explicitly: every morning it finds `paused_operator` orders with `pausedReason === 'machine breakdown'`, calls `repair_machine({conditionGain:20})`, waits for `outOfService` to clear, then calls `activate_work_order` with `'W-owner'` (`src/farmbench/runner/scripted.ts:200-253`); it also proactively repairs grounded machines and schedules maintenance below 80% condition (`:261-278, 606-626`).

**Fix:** add an auto-resume path for machine-breakdown pauses once the machine is repaired (or emit a high-severity alert naming `repair_machine` + `activate_work_order` in the observation when a pause is detected). At minimum, surface `pausedReason` and the enabling tools in `buildObservation` and the prompt so a model can react.

## Delegation nuances

- `get_org_chart` and `get_task_queue` are always available (no predicate) and simply show the owner-only tree before hiring (`src/farmbench/tools/registry/delegation.ts:88-127`); `lat.md/scheduler.md:55` slightly overstates that all chore tools are gated.
- `delegate_work_order` hands a proposed/queued work order to a qualified hired hand, but **the scheduler still owns progress/fuel/wear**, and auto-dispatch prefers the delegate while free and qualified (`lat.md/scheduler.md:55`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`). This is an optimization for labor management, not a replacement for the activation binding.
- One misleading hint: `waterLivestock` rejects with `enablingTool: 'repair_infrastructure_asset'` when the water system is broken, but the same handler can repair it via `waterAction: 'repair'` (`src/farmbench/tools/livestock/registry-livestock.ts:655-666, 838-877`).

**Next:** [stage 4 — crops and harvest](stage-4-crops-and-harvest.md).
