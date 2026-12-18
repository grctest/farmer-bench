# Stage 3 — Operation vocabulary

**Question:** is `WORK_ORDER_OPERATIONS` the complete set accepted by tools?

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (work-orders.ts:71–101) is a closed 25-value tuple, from `till`/`plant`/`fertilize` through `milking` and the two storage entries. `WorkOrderOperation` is derived from it (:104).
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` validates a caller's `operation` against the constant before minting an order (registry-work-orders.ts:911–913), returning `VALIDATION_ERROR` with the offending operation. The public creator tools (`start_work_order` at registry/scheduler.ts:342, `plant_field`, `spray_field`, `harvest_field`, etc.) all funnel through this creator or sibling creators with the same vocabulary.
- `invariants.ts#assertWorkOrders` (invariants.ts:909–910) rejects unknown operations at the invariant gate; `observe-views.ts:4744` publishes `qualifiedOperations` from the same constant.
- `lat.md/scheduler.md:13` explicitly names `WORK_ORDER_OPERATIONS` as the enumeration of supported operations.

## What is broken / missing

**Two published operations have no live creator path.** `store_grain` and `draw_grain` (work-orders.ts:96–100) carry an in-code comment that they are "Reserved for a future queue-backed path"; `src/farmbench/tools/registry/storage.ts#STORAGE_WORK_ORDER_OPERATIONS` (:118–142) confirms storage fill/draw stay **synchronous** and a capacity block "is rejected with the operation name and the enabling tool" (`build_structure`) with `queued: false` — "No work order is minted". Grep finds no `createWorkOrder` call with either operation. An agent reading the published operation list may attempt to schedule a grain-storage work order that can never exist.

Also note that `qualifiedOperations` in the observation is filtered by operator qualification, while the full `WORK_ORDER_OPERATIONS` list is not exposed as a tool — so "complete set accepted by tools" is only enforceable from the hidden constant, not discoverable through the tool surface.

## How to fix

- Remove `store_grain`/`draw_grain` from `WORK_ORDER_OPERATIONS` until a queue-backed storage path exists, or publish them through a distinct `RESERVED_WORK_ORDER_OPERATIONS` subset and label them `reserved` in the observation (e.g. `qualifiedOperations` annotations).
- If kept, add a compile-time check that every member of `WORK_ORDER_OPERATIONS` has at least one creator call site under `src/farmbench/tools/**`, matching the prompt's "published helper with no caller is a defect" rule.

**Evidence:** source-verified (work-orders.ts:71/96, registry-work-orders.ts:911, registry/storage.ts:118, invariants.ts:909). No runtime probe.
