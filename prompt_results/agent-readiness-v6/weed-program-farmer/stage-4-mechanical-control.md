# Stage 4 — Mechanical control

## Stage verdict

Partially functional. Mechanical work orders bind tools and charge labour/fuel/wear through a live completion path, but the freshness of a completed weed pass is not time-bounded (source-verified; runtime not re-probed).

## Scope

Trace `start_work_order operation=weed tool=weeder|hoe` plus activation; verify attachment selection, weed-stage/crop eligibility, partial efficacy, failed-pass seed spread, labour/fuel/wear charges and duplicate completion billing.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `start_work_order`/`activate_work_order` in `src/farmbench/tools/registry/scheduler.ts`; `fieldWorkToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `operation=weed`, `tool=weeder|hoe`, `attachment` via fallback keys and work-order schema. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool` → `createOperationWorkOrder`. | source-verified |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`. | source-verified |
| Engine mutation | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/application-constraints.ts#weedToolDecision`; `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (live caller at `agronomy.ts:1272`). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/work-orders.ts` completion and settlement. | source-verified |
| Persisted state / invariants | `state.workOrders`, `field.weedSeedbank`, ledger postings; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation`, `shopAlerts`, status tools. | source-verified |
| Ledger / NAV / scoring | `weedCompletionCharges` posts labour/fuel/wear; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

An agent books a weed work order with a qualified weeder/hoe attachment, activates it with machine and operator, and completion calls `weedToolDecision` for partial efficacy while `weedCompletionCharges` posts the per-acre cost once per completed order id.

## Negative / guard path

Ineligible crop stage or missing attachment rejects activation; a failed pass spreads seed rather than reducing the seedbank; duplicate completion is guarded by order-id settlement. The stale `weededRecently` guard (WF-08) applies to the downstream seedbank read.

## Citations

`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/application-constraints.ts#weedToolDecision`; `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (:271, :1272).

## Stage findings

- **WF-08 (Medium):** the completion signal consumed by `weededRecently` (`src/farmbench/engine/agronomy.ts:197`) has no time window; see stage 2.
