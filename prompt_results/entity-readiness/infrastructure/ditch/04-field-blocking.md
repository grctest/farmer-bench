# 4. Field blocking and work gating

## Scope

A failed `ditch` must block field work when it has a matching `fieldId` or no
field scope; the rejection must be specific (ids, kinds, repair tool) and clear
when the asset is repaired; the live consumers named in the prompt must be
traced.

## Verdict

**Partially functional.** The block, the specifics and the clearing are correct
— but the block also quarantines the `construct` work order that is supposed to
repair the ditch, which makes the advertised construct-repair path unreachable
([DITCH-01](findings-and-fixes.md)). Two over-broad/under-broad
consumers are recorded ([DITCH-12](findings-and-fixes.md),
[DITCH-04](findings-and-fixes.md)).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `infrastructureBlocksField` | pass | source-verified | `engine/infrastructure-assets.ts` 1438–1448: failed + kind in `DRAINAGE_ASSET_KINDS` (`ditch`,`culvert`,`lane`,`field_entrance`) + (`asset.fieldId === fieldId` or `undefined`) |
| Unscoped asset blocks all fields | pass (as specified) | source-verified | the `undefined` clause matches every field |
| Specific rejection | pass | source-verified | `infrastructureFieldGate` (`infrastructure-service.ts` 318–344) returns `FIELD_BLOCKED_BY_DITCH`, `failedAssetIds`, `failedKinds`, `scope: 'field'|'unscoped'`, `enablingTool: 'repair_infrastructure_asset'` |
| Scheduler consumer — active orders | pass | source-verified | `engine/scheduler/index.ts` ~983–1005: pauses with reason `"field blocked by ditch <ids> (scope)"` plus `FIELD_BLOCKED_BY_DITCH` effect naming `repair_infrastructure_asset` and `resume_work_order` |
| Scheduler consumer — queued orders | pass | source-verified | ~1265: queued order is skipped, not progressed |
| Scheduler consumer — auto-resume | pass | source-verified | ~1835 / ~1913: no resume while blocked |
| `failedInfrastructureKinds` consumers | pass with caveat | source-verified | `engine/housing.ts#validatePastureAssignment` (589) returns `PASTURE_ASSET_FAILED` + `repair_infrastructure_asset` — but it does not filter to fence/gate (DITCH-12); `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` gates well/pump |
| `failedInfrastructureCount` consumers | pass | source-verified | `tools/registry/housing.ts` (`HOUSING_FULL`, `failedBarns`), `failedStorageSpoilageFactor` |
| Block clears on repair | pass | source-verified | `repairInfrastructureAsset` sets `failed:false`; `applyInfrastructureServiceDerates` recomputes the field factors; `infrastructureBlocksField` reads assets directly; the resume loop then admits the order |
| Block does NOT trap the repair order | **fail** | source-verified | `createOperationWorkOrder` binds the construct order to `asset.fieldId` (or the first trafficable field when unscoped), and the scheduler blocks it — DITCH-01 |
| Persistent drainage derate | pass (tiled only) | source-verified | `field.drainage.assetServiceFactor` written by `applyInfrastructureServiceDerates` and read by `effectiveDrainageCoefficientMmPerDay`; general `field.infrastructureServiceFactor` has no reader (DITCH-04) |
| Observation | pass | source-verified | `get_infrastructure_status` adds `blockingCode`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool` when field-bound; `assetWatch` pause attribution |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Gate authority | `engine/infrastructure-assets.ts#infrastructureBlocksField`; explanation `engine/infrastructure-service.ts#infrastructureFieldGate` | source-verified |
| Consumers | scheduler active/queued/resume gates (`engine/scheduler/index.ts`); `validatePastureAssignment` (`engine/housing.ts`); `assertIrrigationOrderGates` (well/pump only); `build_structure` flower-cooler field gate (`tools/registry/structures.ts` 484) | source-verified |
| Rejection payload | `code: FIELD_BLOCKED_BY_<KIND>`, `data: { fieldId, failedAssetIds, failedKinds, scope, enablingTool }`; scheduler pause `pausedReason` string includes ids | source-verified |
| Persisted state | no block flag; derived from `extendedSystems.infrastructure.assets` on every read | source-verified |
| Recovery | `repairInfrastructureAsset` → `failed:false`; then `resume_work_order` (or automagic auto-resume once unblocked) | source-verified |
| Observation/alert | scheduler effect + `get_infrastructure_status.blockingCode` + `ASSET_WATCH_AFFECTS_BY_PAUSE_REASON` (`field blocked by ` → `field_access`) | source-verified |
| Ledger/NAV | block itself posts no cash; repair posts `repairCostCents`; failed asset writes NAV down (stage 09) | source-verified |
| Exact source symbols | `infrastructureBlocksField`, `infrastructureFieldGate`, `failedInfrastructureKinds`, `failedInfrastructureCount`, `DRAINAGE_ASSET_KINDS` | source-verified |

## Detail on the construct-order deadlock

```
start_work_order { operation:'construct', assetId:'D-1' }
  → createOperationWorkOrder: fieldId = asset.fieldId ?? first trafficable field
  → scheduler: if (infrastructureBlocksField(state, order.fieldId)) pause/skip
  → the failed ditch IS the reason the field is blocked
```

An unscoped failed ditch matches every field, so no construct order can run at
all. Recovery then depends on the direct cash repair
(`repair_infrastructure_asset { assetId }`, 15,000c). Passing an explicit,
unblocked `fieldId` is a workaround only on a multi-field farm for a
field-scoped asset. Fix: exempt `construct_infrastructure` orders from the
`infrastructureBlocksField` stall.

## Evidence class

`source-verified`. No runtime probe was run.

