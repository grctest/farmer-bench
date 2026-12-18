# Stage 5: Build, repair and condition restoration

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_infrastructure_asset` registered once (M/A/E, aliases); `start_work_order` is registered but **omits `assetId`** (CU-CONSTRUCT-SCHEMA) |
| Reachable | FAIL (construct path) | direct paid repair is reachable; a `construct_infrastructure` order cannot be booked through the public schema |
| Executed | PARTIAL | direct repair and the follow-up construct repair execute; completion of the construct order itself is inert (CU-CONSTRUCT-COMPLETION-FRICTION) |
| Effective | PASS where reached | direct repair → condition 100 + `failed:false`; construct repair → +10, idempotent on `lastConstructWorkOrderId` |
| Observable and recoverable | PASS | failure notice names `repair_infrastructure_asset`; no `NO_REPAIR_NEEDED` cash mint |
| Settled and durable | PASS | single repair ledger posting; service derates recomputed; stamps cleared |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** `repair_infrastructure_asset` / `repair_infrastructure` (`tools/registry/infrastructure.ts`, order 59.93) admits `assetId`/`asset_id`, `workOrderId`/`work_order_id`/`order_id`; engine-owned economics. `start_work_order` / `start` (`tools/registry/scheduler.ts#start_work_order`) uses `schemaWithExtraArgs('start_work_order','scheduler',{requiredAttachmentId,attachmentKind,depthCm,passes})`, which is built from `input-schema-fallbacks.json#start_work_order` — that fallback contains `structureId`/`structure_id` but **not `assetId`/`asset_id`**; its schema is closed (`additionalProperties:false`). `validateToolArgs` enforces this via `validationInputSchema = aliasExpandedSchema(inputSchema)`.
- **Registration and availability predicate.** Both tools are admitted by `providerVisibleTools` and `availableToolsForState` with no domain prerequisite.
- **Handler.** `repair_infrastructure_asset` first looks up the asset (`UNKNOWN_ID`). If a `work_order_id` is supplied it requires a `complete` `construct` order whose `effectData.kind === 'construct_infrastructure'` and `assetId` matches the target, else `PRECONDITION_FAILED` with `start_work_order` as the enabling tool; it then calls `applyInfrastructureConstruction` and returns `OK` with `costCents: 0` on success or `NO_CONSTRUCT_REMAINING` when idempotence refuses a repeat. Without a work order it refuses `NO_REPAIR_NEEDED` when healthy and `INSUFFICIENT_CASH` when cash < repair cost, then calls `repairInfrastructureAsset`.
- **Engine mutation.** `repairInfrastructureAsset` (`infrastructure-assets.ts#repairInfrastructureAsset`) sets `conditionPct:100`, `failed:false`, `lastInspected*`, clears notice stamps and posts `repairs`/`cash` for `repairCostCents` (15,000c for culvert) once. `applyInfrastructureConstruction` (`infrastructure-assets.ts#applyInfrastructureConstruction`) applies +`CONSTRUCT_CONDITION_GAIN_PCT = 10`, stamps `lastConstructWorkOrderId`, keeps `failed` only while condition remains ≤ `STRUCTURE_FAILED_CONDITION_PCT = 20`, emits `INFRASTRUCTURE_CONSTRUCTED`, and posts no cash. `applyStructureConstruction` (`infrastructure-assets.ts#applyStructureConstruction`) is the parallel structure-only writer, idempotent on the same `lastConstructWorkOrderId`.
- **Scheduler/Night caller.** `createOperationWorkOrder` (`tools/registry-work-orders.ts#createOperationWorkOrder`, reachable from `start_work_order`) builds `effectData.kind='construct_infrastructure'` with `assetId` and the published gain, ignoring caller `conditionGain`. On completion `scheduler/index.ts:2616` calls `applyFieldOperationCompletion` (`engine/crop-operations.ts#applyFieldOperationCompletion`), which at `:1605-1606` returns state unchanged unless `effectData.kind === 'construct_structure'` — so a completed infrastructure construct order grants no condition by itself.
- **Persisted state and invariants.** `lastConstructWorkOrderId`, `lastConstructMachineId`, `conditionPct`, `failed`, notice stamps; `assertInfrastructureState` validates condition and failure dates.
- **Observation/alert.** Failure notices point to `repair_infrastructure_asset`; `INFRASTRUCTURE_CONSTRUCTED` reports the gain; `get_infrastructure_status` returns `costCents` and `conditionPct`.
- **Ledger/NAV settlement.** Paid repair posts one balanced entry; construct repair posts none; NAV recovers from `basis×condition − writeDown` in `infrastructureAssetNavValueCents`.
- **Exact symbols.** `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`, `clearLinkedStorageFailure`, `createOperationWorkOrder`, `applyFieldOperationCompletion`, `schemaWithExtraArgs`, `validateToolArgs`.

## Entity-specific checks

- `repairInfrastructureAsset` sets condition 100 and `failed:false`: `infrastructure-assets.ts:1015-1025`. **source-verified**
- `clearLinkedStorageFailure` sets the linked asset to condition 100 / `failed:false` without a second charge (`infrastructure-assets.ts#clearLinkedStorageFailure`, called from `machinery-repair.ts:639`); this is a bin/silo path, not the culvert repair path. **source-verified**
- `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts:111`); construct gain is engine-owned in `createOperationWorkOrder` (caller value echoed as ignored). **source-verified**
- `applyInfrastructureConstruction` and `applyStructureConstruction` are idempotent on `lastConstructWorkOrderId`; a failed job / repeat id returns `applied:false` with no cash and no condition. **source-verified**
- **CU-CONSTRUCT-SCHEMA** and **CU-CONSTRUCT-COMPLETION-FRICTION** apply here (see [findings-and-fixes.md](findings-and-fixes.md)). **source-verified**

## Findings

- [CU-CONSTRUCT-SCHEMA](findings-and-fixes.md#cu-construct-schema) (High), [CU-CONSTRUCT-COMPLETION-FRICTION](findings-and-fixes.md#cu-construct-completion-friction) (Medium).

Back to the [pack index](README.md).
