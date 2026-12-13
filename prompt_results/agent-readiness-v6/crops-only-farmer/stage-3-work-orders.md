# Stage 3 - Work orders

Question: do crop work-order proposals bind or queue, activate actionably, and run through a real scheduler with qualified machine/operator, coverage masks, pause/resume/cancel and correct costs?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Propose/plant | `plant_field` | field-work registry | `src/farmbench/tools/registry/field-work.ts:290-368`; `registry-work-order-planting.ts#createPlantingWorkOrder` |
| Propose/harvest | `harvest_field` | field-work registry | `field-work.ts:645-697`; `registry-work-order-harvest.ts#createHarvestWorkOrder` |
| Spray/fertilise/lime/irrigate | tools | field-work entries | `field-work.ts:369-644` |
| Order creation | engine | `createWorkOrder` | `src/farmbench/engine/scheduler/work-orders.ts` |
| Activation | tool helper | `maybeActivateCropWorkOrder` / `activateCropWorkOrderCore` | `src/farmbench/tools/registry-work-orders.ts:2485-2635` |
| Machine/operator binding | activation | `activateOperationWorkOrder` + `capacityResourcesForState` | `registry-work-orders.ts:2547-2557` |
| Queue on capacity | activation | `queueWorkOrder(order, 'phase_capacity')`, code `QUEUED` | `registry-work-orders.ts:2598-2612` |
| Capability gates | activation | `IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`, `CROP_SCOPE_MISMATCH` | `registry-work-orders.ts:2561-2597` |
| Scheduler | Night system | `runScheduler` | `src/farmbench/engine/scheduler/index.ts:2452`; `systems.ts:172` |
| Advance/complete | engine | `advanceWorkOrder`, `completeWorkOrder` | `scheduler/index.ts:1112`; `scheduler/work-orders.ts:1184`, `:1320` |
| Coverage | engine | `isOrderCoverageComplete` | `scheduler/work-orders.ts:1184`, `:1320` |
| Pause/resume/cancel | tools | `pause_work_order`, `resume_work_order`, `cancel_work_order`, `start_work_order`, `activate_work_order` | `src/farmbench/tools/registry/scheduler.ts:340-520`, `:1297` |
| Completion | engine | `applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion.ts`; `scheduler/index.ts:10` |
| Schema export | dispatch | `exportToolSchemas`, `fallbackArgKeysFor` | `src/farmbench/tools/registry.ts`; `input-schema-fallbacks.ts#fallbackArgKeysFor` |

## What works

- Every crop operation has a proposal entry, and activation persists the order before binding: with no machine/operator it returns an activation view naming `activate_work_order`; with only one of the pair it reports the missing field; capability failures are refused with `configure_machine` and (for crop-scope) drop the proposal; pure capacity failures queue instead of performing bad work.
- The scheduler runs as a TickSystem at Night with state-derived capacity and per-order resume conditions, and completion goes through one crop-completion handler.
- Coverage masks are the completion authority (`isOrderCoverageComplete`), and pause/resume/cancel/start tools are registered.

## What is broken or missing

- **The harvest ceiling advisory is computed from the pre-activation state and the last work order even when activation failed or the order was dropped** (`registry-work-orders.ts:2615-2635`): the returned data can describe a refused order as if it existed.
- **Work-order schema parity was not exhaustively compared** across every handler action, snake_case alias and generated fallback; only the planting/harvest activation path was read.
- **Paused/overdue resume costs** were verified through the Night resume plan, not at the tool.

## Verdict for this stage

Partially functional: the lifecycle is real and robustly gated; the advisory-after-refusal detail and exhaustive schema parity remain open.

## Fixes

1. Return the harvest ceiling advisory only when `result.code` is `OK`/`QUEUED` and the order still exists.
2. Add a schema-parity test iterating every action and alias against the handler's accepted keys.

## Regression scenarios

- Positive: a planting proposal with a capable machine and operator activates and completes, consuming seed and advancing coverage.
- Negative: a proposal with no operator returns an activation view, not a completed operation; an incompatible implement is refused with `configure_machine` and no stranded order.
