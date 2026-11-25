# Stage 3 — Work orders (crops-only)

**Stage verdict:** Partially functional.

**Scope:** `plant_field`/`spray_field`/`fertilise_field`/`apply_lime`/`irrigate_field`/`harvest_field` proposals → activate/queue → `runScheduler` → completion handler; `start`/`pause`/`resume`/`cancel_work_order`, coverage masks, qualified machine/operator binding; direct `scout_field`/`soil_test`.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Multiple registrations. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `#withRequiredArgs` | source-verified | Required alternatives and aliases for field_id/crop/rate. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Activation/resume validation. |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified | Proposals. |
| Engine mutation | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder`, `#completeWorkOrder`, `#isOrderCoverageComplete` | source-verified | Coverage/capacity lifecycle. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Qualification/capacity gates. |
| Persisted state / invariants | `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` (351–370), `#assertTransition` (1340–1345) | source-verified | `complete: []` terminal. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Resume conditions published. |
| Ledger / NAV / scoring | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | Settlement on completion. |

## Positive path

Proposals bind or queue with an actionable activation path; `runScheduler` enforces qualifications and capacity; completed plant/harvest orders settle into `cropStand` and graded lots.

## Negative / guard path

When settlement throws (or the crop catalog is unavailable) for an order already `complete`, `failCropSettlement` calls `failWorkOrder`, whose `assertTransition('failed')` throws because `ALLOWED.complete` is empty — a harness-level `TypeError` instead of a non-destructive rejection. Haul orders settle through `applyHaulWorkOrder` inside crop completion, so this path is reachable for the elevator logistics loop.

## Findings

- CRP-01 (Critical): completed-order settlement failure crashes the run — [findings-and-fixes.md](findings-and-fixes.md).
