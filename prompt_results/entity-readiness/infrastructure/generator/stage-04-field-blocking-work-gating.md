# Stage 04 — Field blocking and work gating — generator

**Verdict: Partial (source-verified).** The boolean block is live and clears on repair; the structured, named gate is implemented but only consumed by the status tool, not by the scheduler pause.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Boolean field block on failed asset | source-verified | infrastructure-assets.ts:735-744 `infrastructureBlocksField` |
| Failed-kind listing | source-verified | infrastructure-assets.ts:722-733 `failedInfrastructureKinds` |
| Live scheduler consumers | source-verified | scheduler/index.ts:828,1073,1433,1491 |
| Structured gate with ids/kinds/repair tool | source-verified | infrastructure-service.ts:266-290 `infrastructureFieldGate` |
| Structured gate used only by status tool | source-verified | infrastructure.ts:373 (only non-definition caller) |
| Scheduler pause reason is hardcoded weather | source-verified | scheduler/index.ts:830-849 |
| Clears when repaired | source-verified | repairInfrastructureAsset sets failed:false (infrastructure-assets.ts:510-513) |

## Trace

- **Public gate:** no dedicated tool; the block is consumed by work-order scheduling. `field-work-irrigation-gates.ts:46` reads `failedInfrastructureKinds` for irrigation orders; `housing.ts:431` reads it for pasture assignment; `scheduler/index.ts:828,1073,1433,1491` reads `infrastructureBlocksField`.
- **Matching rule:** an asset blocks when `failed === true` and (`fieldId === order.fieldId` OR `fieldId === undefined`) (:739-743).
- **Structured alternative:** `infrastructureFieldGate` returns `{blocked:true, code:'FIELD_BLOCKED_BY_<KIND>', data:{fieldId, failedAssetIds, failedKinds, scope, enablingTool:'repair_infrastructure_asset'}}` (infrastructure-service.ts:266-290). Its only live caller is `get_infrastructure_status` (infrastructure.ts:373-383).
- **Rejection path:** the scheduler pause uses `pauseWorkOrder(order,'weather','field not trafficable',...)` and emits `WORK_ORDER_PAUSED` with `enablingTool:'advance_one_day'` (scheduler/index.ts:832-849), hiding the failed generator asset id even though the gate could disclose it (F-03).

The block is non-destructive and recoverable: repairing clears `failed`, and the order auto-resumes. No runtime probe.
