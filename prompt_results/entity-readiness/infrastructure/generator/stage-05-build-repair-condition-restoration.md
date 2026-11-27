# Stage 05 — Build, repair and condition restoration — generator

**Verdict: Partial (source-verified).** Direct repair is fully live; the construct-work-order restoration helper exists but cannot be reached through the normal construct order path for this kind.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| repairInfrastructureAsset sets 100 / failed:false | source-verified | infrastructure-assets.ts:498-555 |
| No-op repair guard in engine and tool | source-verified | infrastructure-assets.ts:509; infrastructure.ts:297-303 |
| Repair posts cash once | source-verified | infrastructure-assets.ts:523-542 |
| `clearLinkedStorageFailure` restores linked asset | source-verified | infrastructure-assets.ts:470-495 |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10` | source-verified | infrastructure-assets.ts:89 |
| `applyInfrastructureConstruction` exists, idempotent on work order | source-verified | infrastructure-assets.ts:565-651 |
| Construct order requires an existing `structureId` | source-verified | tools/registry-work-orders.ts:296-337 |
| Construct completion only calls `applyStructureConstruction` | source-verified | crop-operations.ts:1211-1219 |

## Trace

- **Direct repair tool:** `repair_infrastructure_asset` (infrastructure.ts:227-331) rejects unknown id (`UNKNOWN_ID`), returns `NO_REPAIR_NEEDED` for a healthy asset (:297-303), checks cash (:304-310), calls `repairInfrastructureAsset`. The engine sets `conditionPct:100`, `failed:false`, inspection stamps (:510-520) and posts one `repairs`/`cash` entry (:523-542). A second identical call is a no-op (F-07 from the earlier audit is resolved in current source).
- **Work-order path:** the tool accepts `work_order_id`/`order_id`, requires a complete `construct` work order (infrastructure.ts:245-264), then calls `applyInfrastructureConstruction` (:265-273), which applies +10 condition (capped 100), stamps `lastConstructWorkOrderId`, and posts no cash (:565-651). It returns `NO_CONSTRUCT_REMAINING` when already applied (:274-284).
- **Reachability defect (F-01):** `createOperationWorkOrder` requires a `structureId` that exists in `state.structures` (tools/registry-work-orders.ts:296-337), and `applyFieldOperationCompletion` construct arm only calls `applyStructureConstruction` for `construct_structure` effects (crop-operations.ts:1211-1219). Registering a generator asset creates no `state.structures` row, so no legitimate construct work order can target it. The work-order branch of `repair_infrastructure_asset` is only reachable by reusing a completed construct order bound to an unrelated structure (a caller-forged cross-boundary binding).
- **Linked storage:** `clearLinkedStorageFailure` (infrastructure-assets.ts:470-495) restores the asset whose id equals/contains `structure.infrastructureAssetId ?? structure.id`; it posts no second charge. Relevant only for bin/silo kinds, not generator.

A failed job grants no free condition: the work-order branch requires `status === 'complete'` and the direct branch requires cash.
