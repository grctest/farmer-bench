# Stage 6 — Terminal rebinding

**Question:** can a done/cancelled order be rebound to a new field or operation?

## What works (source-verified)

- `ALLOWED` terminal rows are empty (`work-orders.ts:578–580`), so `assertTransition` refuses any outgoing edge from `complete`, `cancelled` or `failed`; `cancelWorkOrder`/`failWorkOrder`/`completeWorkOrder` all release bindings through `withReleasedBindings` (work-orders.ts:778/865/877/1535), setting `machineId`/`operatorId` to null. `completeWorkOrder` also stamps `lastMachineId` for the audit trail.
- A full source scan finds **no tool that mutates `fieldId` or `operation` of an existing work order**. `start_work_order` creates fresh orders (`registry/scheduler.ts:377` → `createOperationWorkOrder`); `verify_field` and replant create new ids via `allocateWorkOrderId` (`registry/scheduler.ts:839–849`, :977); `reorder_work_order` only changes `priority` (`carry-over.ts#reorderWorkOrder`:482–490).
- `src/farmbench/engine/delegation.ts#delegateWorkOrder` (:823–842) — the one path that reassigns an order's worker — explicitly refuses unless `status` is `queued` or `proposed` (`WORK_ORDER_NOT_QUEUED`), so terminal orders cannot be re-handed either.
- `src/farmbench/engine/scheduler/index.ts#failCropSettlement` (:143–175) persists a settlement failure on a **complete** order as `settlementFailedReason` and a deduplicated `CROP_SETTLEMENT_FAILED` notice instead of forcing an illegal `complete → failed` transition; `lat.md/finance-night.md:55` documents this.

## What is broken / missing

- **Direct terminal writes bypass the owner's transition guard (F6).** Four specialist families set `status: 'complete'` on an existing `state.workOrders` row without calling `completeWorkOrder`:
  - `src/farmbench/engine/animal-enterprises.ts:1359–1361` (fish harvest; guarded by `order.status === 'active'` at :1320, but leaves `machineId`/`operatorId` bound and does not stamp `lastMachineId`).
  - `src/farmbench/tools/registry-work-orders.ts:2577–2583` (winterise irrigation).
  - `src/farmbench/tools/registry/infrastructure.ts:1101–1110` (tile repair; filters terminal with an inline array at :1094, clears only `machineId`).
  - `src/farmbench/tools/registry/machinery/hire-contractor.ts:973,1150,1197,1242` (synthetic `WO-CONTRACTOR-*` orders constructed already complete).
  
  These do not currently enable a rebind, but terminal immutability here rests on ad-hoc per-writer status checks rather than on `ALLOWED`; a future writer can flip a terminal order without any guard because `assertTransition` is not on these paths. None of them call `recordCompletedWorkOrder` (only `scheduler/index.ts:2540` does), so their operations-log/settlement semantics differ from scheduler orders.

- Terminal-status membership duplication (F2) means "terminal" is decided in 11 places rather than by the owner; see stage 2.

## How to fix

- Route the fish/winterise/tile paths through `completeWorkOrder` (or a new exported `finalizeWorkOrder` that wraps it and accepts an optional effect transform), so bindings are released and `lastMachineId` is stamped uniformly.
- For synthetic contractor rows, mint them through a dedicated `createRecordedWorkOrder` helper that derives `status:'complete'` from `ALLOWED` rather than a raw literal.
- Call `recordCompletedWorkOrder` for these completions where an operations-log entry is meaningful, or document them as exempt with an explicit `recordedOnly` flag already present on the effect data.

**Evidence:** source-verified (work-orders.ts:562/778/865/877/1535; registry/scheduler.ts:377/839/977; carry-over.ts:482; delegation.ts:823; scheduler/index.ts:143; animal-enterprises.ts:1320/1359; registry-work-orders.ts:2577; infrastructure.ts:1094/1101; hire-contractor.ts:973/1150/1197/1242). No runtime probe.
