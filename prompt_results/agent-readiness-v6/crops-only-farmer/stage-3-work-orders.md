# Stage 3 — Work orders

**Question:** Do plant/spray/fertilise/lime/irrigate/harvest proposals bind or queue through `activate_work_order`/`runScheduler`, with real completion handlers, capacity and recovery, while scouting/soil-test remain direct actions?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `createWorkOrder`, `advanceWorkOrder`, `completeWorkOrder`, `isOrderCoverageComplete` exported | `src/farmbench/engine/scheduler/work-orders.ts` lines 479,933,1201,1086 | source-verified | Pass |
| `runScheduler` exported and wired as a tick system | `engine/scheduler/index.ts#runScheduler` line 599; `createSchedulerSystem` line 1844; canonical `scheduler` slot in `engine/tick.ts:29` | source-verified | Pass |
| Proposal → bind/queue helper | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` line 2066; `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified | Pass |
| Planting/harvest work-order builders registered | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` line 494; `registry-work-order-harvest.ts#createHarvestWorkOrder` line 93 | source-verified | Pass |
| Field-work tools registered once with alternatives | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry.ts#exportToolSchemas` line 802 | source-verified | Pass |
| Fallback schemas expose handler keys/aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` line 881 | source-verified | Pass |
| Completion handlers mutate crop/soil truth | `engine/crop-completion.ts#applyCropWorkOrderCompletion` line 2633; `engine/crop-operations.ts#applyFieldOperationCompletion` line 1203 | source-verified | Pass |
| `scout_field`/`soil_test` are direct actions with latency | `fieldWorkToolEntries`; `lat.md/crop-operations.md` (1–3 business-day soil-test result) | source-verified | Pass |
| Paused/overdue orders resume or cancel | `engine/scheduler/carry-over.ts#autoResumeDecision` line 502, `#applyResumeCancel` line 600; called by `runScheduler` at `scheduler/index.ts:1445,1526` and by scheduler tools | source-verified | Pass |

## Trace

- **Public tools:** `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field`, `activate_work_order`, `start_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, `scout_field`, `soil_test`, `run_scheduler`.
- **Schema:** field-work entries provide closed schemas with `machineId`/`operator` alternatives; fallback keys add snake_case aliases (`machine_id`, `operator_id`).
- **Handler:** builders call `maybeActivateCropWorkOrder`; with explicit machine+operator they bind immediately, otherwise they return `QUEUED`/an `activate_work_order` view.
- **Engine mutation:** work-order record with coverage masks, machine/operator bindings, cost reservations.
- **Night/tick caller:** `runScheduler` dispatches active orders, applies qualification/capacity gates, and calls crop/field completion handlers.
- **Observation:** work-order rows with `workOrderStatus`, `progressPct`, `resumeConditions`, and alerts naming `repair_machine`/`activate_work_order` on breakdown/weather pauses.
- **Ledger/NAV:** costs bound at activation (seed only when bound), completion posts crop stand/graded lots.

## What works

The work-order loop is genuinely implemented: proposals become active or queued, the scheduler is a canonical tick system with real qualification/capacity gates, and completion handlers persist crop stand and soil changes. Coverage masks are bounded (`WORK_ORDER_MASK_CELL_CAP = 100_000`, `MAX_COVERAGE_COLS = 100_000`) and invariant-checked. Paused/resume decisions call the same `autoResumeDecision` engine function from both Night and tools.

## What is broken or missing

Activation requires the agent to supply both a qualified machine and operator or accept a queued order; `get_action_capacity` exposes slots but the proposal result's `activate_work_order` hint is the only bridge. On a `standard` ruleset, zone coverage masks and per-zone VRI are not active, so a crops-only agent cannot use zone-sliced work orders without `--ruleset realism_v1`. No runtime probe confirmed that a queued order is promoted within the 365-day horizon.

## Fix

Include `canActivateNow`, `missing: ['machineId','operator']` and `estimatedPromotionDay` in `maybeActivateCropWorkOrder`'s queued result, and publish `ruleset` alongside field status so an agent knows zone tooling is inactive.

## Regression scenarios

- **Positive:** `plant_field` with a capable machine and operator → `active` order → `runScheduler` → crop stand with persisted seed rate.
- **Negative:** `plant_field` with no machine → `QUEUED` with `activate_work_order`; seed inventory unchanged until binding.
