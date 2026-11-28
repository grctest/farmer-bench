# Stage 3 — Work orders — crops-only farmer

**Verdict: Fully functional. Evidence: source-verified.**

Proposals from `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field` must bind or queue, activate, run through the scheduler, and support pause/resume/cancel with actionable results.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `tools/registry/field-work.ts#fieldWorkToolEntries`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`, `tools/registry/scheduler.ts#schedulerToolEntries` | registered groups; exported schema admits handler actions/aliases (`tools/input-schema-fallbacks.ts#fallbackArgKeysFor`) | source-verified |
| Create/advance/complete | `engine/scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder`, `#completeWorkOrder`, `#isOrderCoverageComplete` | exported and used (`:479,933,1201,1086`) | source-verified |
| Activation | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | binds or queues; actionable activation result | source-verified |
| Scheduler | `engine/scheduler/index.ts#runScheduler` | canonical tick system; qualification/capacity gates; one `machineCapabilityVerdict` for dispatch and resume (v6 remediation); settlement fault → `settlementFailedReason` + `CROP_SETTLEMENT_FAILED` notice | source-verified |
| Resume/cancel | `engine/scheduler/carry-over.ts#autoResumeDecision`, `#applyResumeCancel` | live Night and tool callers; stale-paused suppression while owner unavailable (scheduler/index.ts:1881–1904) | source-verified |

## Trace

- **Exposed / reachable:** one registration per tool; schema parity held; enabling tools reachable.
- **Executed / effective:** real qualification and capacity gates; paused/overdue orders resume or cancel with correct costs; direct scouting (`scout_field`, `soil_test`) is not a scheduler order.
- **Observable / recoverable:** resume conditions and auto-cancel countdowns in `get_work_orders`; rejections name enabling tools.
- **Settled / durable:** completion binds to `recordCompletedWorkOrder`; invariants hold after Night.
- **Repeatable:** second order cycle works; guard paths fail safely.

## What works
Full proposal → queue → activation → scheduler → completion rail; recent v6 fixes unified machine capability gating and settlement-fault handling.

## What is broken or missing
No work-order-stage finding. Soil-test latency disclosure is tracked at CRO-05 (stage 7).

## How to fix
None for work orders.
