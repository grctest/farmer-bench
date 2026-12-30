# 04 — Field blocking and work gating

## Scope

Verify `infrastructureBlocksField`, `failedInfrastructureKinds`/`failedInfrastructureCount` and their live consumers block work when a failed lane is field-scoped or unscoped, and that the rejection is specific, non-destructive, and clears on repair.

## Evidence matrix

| Gate | Consumer | Predicate | Persisted state | Rejection | Clears on repair | Status | Evidence |
|---|---|---|---|---|---|---|---|
| Scheduler dispatch | `src/farmbench/engine/scheduler/index.ts` lines 987, 1265, 1835, 1913 | `infrastructureBlocksField(state, order.fieldId)` | reads `failed` assets of `DRAINAGE_ASSET_KINDS` (ditch/culvert/lane/field_entrance) scoped to field or unscoped | pauses order with `pausedReason: 'field blocked by lane asset(s) <id> (field\|unscoped)'`, emits `FIELD_BLOCKED_BY_LANE`, `enablingTool: repair_infrastructure_asset` | yes — repair clears `failed`, gate reopens | **pass** | source-verified |
| Status | `get_infrastructure_status` | `infrastructureFieldGate(state, asset.fieldId)` | — | `blockingCode: FIELD_BLOCKED_BY_LANE`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool` | yes | **pass** | source-verified |
| Irrigation order gate | `field-work-irrigation-gates.ts#assertIrrigationOrderGates` | `failedInfrastructureKinds(state, field.id)` | — | `IRRIGATION_ASSET_FAILED` (only well/pump) | yes | **pass** (lane does not block irrigation order-time — it blocks dispatch) | source-verified |
| Pasture/housing | `src/farmbench/engine/housing.ts` line 589 | `failedInfrastructureKinds(state, fieldId).length > 0` | — | `PASTURE_ASSET_FAILED` + `enablingTool` | yes | **pass** (but blocks on any kind, including lane; no ao ids named) | source-verified |
| Order-time gate | registry-work-orders / plant etc. | not gated at creation; gate is at dispatch | — | dispatch pause | yes | **pass** | source-verified |
| Asset watch | `observe-views.ts#projectAssetWatch` | reads paused order reason containing the asset id | — | maps `field blocked by ` → `repair_infrastructure_asset` | yes | **pass** | source-verified |

## Trace

1. `infrastructureBlocksField(state, fieldId)` (line 1438) returns `some(asset => asset.failed === true && DRAINAGE_ASSET_KINDS.includes(asset.kind) && (asset.fieldId === fieldId || asset.fieldId === undefined))`. `lane` is in `DRAINAGE_ASSET_KINDS`, so a failed field-scoped or unscoped lane blocks.
2. `infrastructureFieldGate` (infrastructure-service.ts line 322) builds the structured form: `code: FIELD_BLOCKED_BY_<KIND>`, `failedAssetIds`, `failedKinds`, `scope: 'field' | 'unscoped'`, `enablingTool: 'repair_infrastructure_asset'`.
3. Scheduler gates: while dispatching running orders and while promoting queued orders and resuming paused ones, it pauses/skips with `pausedReason = field blocked by lane asset(s) lane-1 (field)` and emits the code; the `enablingTool` is carried on the emitted effect.
4. `housing.ts` uses `failedInfrastructureKinds(state, fieldId)` (any failed kind, field-scoped or unscoped) to refuse pasture assignment with `PASTURE_ASSET_FAILED`.
5. `field-work-irrigation-gates.ts` uses `failedInfrastructureKinds` for well/pump only; a failed lane blocks those orders at dispatch, not at order creation.
6. Recovery: `repairInfrastructureAsset` clears `failed` and conditions 100 → `infrastructureBlocksField` returns false and `applyInfrastructureServiceDerates` restores the field factors. Nothing is refunded or double-charged; a `dispose_infrastructure_asset` also clears the block (since it reads the asset list) but leaves stale field factors (LANE-10).

## Findings

- No direct field-blocking defect.
- **LANE-10 (Low):** disposal does not rerun `applyInfrastructureServiceDerates`, so stale `field.drainage.assetServiceFactor` survives after a failed lane is removed.
- **LANE-15 (Low):** asset watch marks lane affects as `field_access` only; a failed lane also feeds the drainage derate.
- **LANE-05 (Medium):** the general `field.infrastructureServiceFactor` the block-free path writes has no reader.

## Verdict

- **Fully functional** for the block itself (specific, state-backed, non-destructive, clears on repair), with the Low/Medium caveats above.
- Evidence class: `source-verified`; `runtime-probed`: none.
