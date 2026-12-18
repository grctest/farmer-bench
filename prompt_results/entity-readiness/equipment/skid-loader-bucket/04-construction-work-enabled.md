# Stage 4: Construction work enabled

**Stage verdict: Partially functional** — a `construct` work order bound to `skid_loader_bucket` does change structure condition, but only by a flat, unpriced 10 points (Critical finding). Evidence class **source-verified**; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `start_work_order` accepts `operation: 'construct'`, `structureId`/`assetId`, `requiredAttachmentId`, `attachmentKind` |
| Reachable | PASS | Opening structures at condition 60–80; 10,000,000c cash; bucket or loader binding passes capability gate |
| Executed | PASS | Scheduler completes the order and calls `applyFieldOperationCompletion` → `applyStructureConstruction`, idempotent on `lastConstructWorkOrderId` |
| Effective | FAIL (Critical) | Condition gain is a flat `CONSTRUCT_CONDITION_GAIN_PCT = 10`, independent of hours, load, attachment, fuel or site damage |
| Observable and recoverable | PASS | Missing structure/asset, wrong attachment and work-window refusals are specific with enabling tools |
| Settled and durable | PASS | Structure condition/resale and `lastConstructMachineId`/`lastConstructWorkOrderId` persist; invariant check post-invoke |
| Repeatable and economical | NOT VERIFIED | Repeat order on the same `workOrderId` restores nothing; profit not evidenced |

## Complete trace

- **Public tool/action & schema:** `start_work_order` (`scheduler`, order 10, phase `M/A/E`, hand-written `schemaWithExtraArgs` with `requiredAttachmentId`, `attachmentKind`, `structureId`, `operation`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` 342–382). `activate_work_order` (order 12, 388–451) binds machine/operator.
- **Registration & availability predicate:** `TOOL_REGISTRY` unique names; `providerVisibleTools`/`availableToolsForState` admit scheduler tools by phase; no domain prerequisite for `construct`.
- **Handler:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (822–1354); `constructEffect` at 849–895; `VALIDATION_ERROR` when neither `structureId` nor `assetId` is given (896–906); accepted caller `conditionGain` echoed in `ignoredArgs` (846–848, 1313–1315).
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (1540–1609) — gain clamped 0–100 (1567), no-op when `lastConstructWorkOrderId === input.workOrderId` (1571), condition raised by the gain (1580), resale recomputed from `fullResaleValueCents` (1581–1589), `constructReady`/`lastConstructMachineId`/stamps written (1601–1607).
- **Scheduler/Night caller:** `src/farmbench/engine/scheduler/index.ts` calls `applyFieldOperationCompletion` at 2616; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1596–1614) dispatches `construct` to `applyStructureConstruction` using `effectData.conditionGain ?? CONSTRUCT_CONDITION_GAIN_PCT`. `construct` maps to the `machine_operator` specialty (`scheduler/index.ts` 267).
- **Persisted state & invariants:** `structure.condition`, `structure.resaleValueCents`, `structure.fullResaleValueCents`, `structure.lastConstructWorkOrderId`, `structure.lastConstructMachineId`, `structure.constructYearIndex/constructDay/constructReady`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks money and references.
- **Observation/alert:** `get_work_orders`/observation expose order status; structure condition is observable via `get_machinery_status`'s structure-adjacent reads and `buildObservation` valuation; work-window and attachment refusals name enabling tools.
- **Ledger/NAV settlement:** `postWorkOrderCosts` posts actual fuel and wear once (`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, 2127–2194); structure NAV reads condition-scaled resale (`src/farmbench/engine/scoring.ts`, `#structureResaleValueAtCondition` path). `applyStructureConstruction` itself posts no cash.
- **Exact source symbols:** `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` (111 = 10), `#applyStructureConstruction` (1540); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (112, exact-attachment gate 385–424, dead sub-task block 435–519).

## Entity-specific checks (prompt section 3, stage 4)

- **Construct order bound to bucket changes structure condition, source-verified:** `applyFieldOperationCompletion` only acts when `effectData.kind === 'construct_structure'` (1606), then calls the idempotent authority (1607–1613). Completion is reached from the scheduler (2616). The bucket qualifies because its catalog kind is `loader` and capabilities include `construct`; the exact-attachment gate (`requiredAttachmentId: skid_loader_bucket`) is enforced at activation (385–404).
- **Flat gain (finding SLB-CONSTRUCT-GAIN), source-verified:** `createOperationWorkOrder` pins `conditionGain: CONSTRUCT_CONDITION_GAIN_PCT` (867, 891) and ignores a caller value (echoed in `ignoredArgs`). `applyStructureConstruction` adds exactly that clamped number (1580) — no hours, load, attachment rating, fuel burn or damaged-area term. A 0.5 h bucket job and a full-day bucket job restore the same 10 points. **Critical.**
- **Idempotency, source-verified:** `lastConstructWorkOrderId === input.workOrderId` is a no-op (1568–1578); replaying the same order cannot compound condition.
- **Non-construction job refused, source-verified:** `start_work_order` with `operation: 'construct'` and no `structureId`/`assetId` returns `VALIDATION_ERROR` (896–906); `applyFieldOperationCompletion` returns state unchanged for a construct order whose effect is not `construct_structure` (1606). `machineCapabilityVerdict` refuses a non-capable machine with `IMPLEMENT_INCOMPATIBLE` and `enablingTool: 'configure_machine'` / `'buy_machine'`.
- **"Cheapest attachment at 1.8 m, used for earthmoving", source-verified:** the bucket is the lowest-priced 1.8 m loader attachment in the catalog (150,000c new vs blade 180,000c/forks 165,000c), with `suitableConstructTasks: ["dig","lift","carry"]`. Its earthmoving suitability is table-driven (`ATTACHMENT_CONSTRUCT_SUITABILITY`, 1975).

## Findings

- **SLB-CONSTRUCT-GAIN / EQ-C1 (Critical, open)** — flat 10-point construct gain, not priced by work performed. Fix and paired regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
