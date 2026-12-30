# 4. Field blocking and work gating

## Scope

Verify `infrastructureBlocksField`, `failedInfrastructureKinds` and their live
consumers (`housing.ts`, `tools/registry/field-work-irrigation-gates.ts`,
`scheduler/index.ts`) block work when a failed `field_entrance` has a matching
`fieldId` or no field scope, and that the rejection is specific and clears when
the asset is repaired.

## Verdict

**Partially functional.** The blocking predicate is live, field-scoped or
farm-wide, mirrored by a structured gate naming the failed ids/kinds and
`repair_infrastructure_asset`, and cleared by repair. Already-active orders
pause with an explicit reason; however, newly queued orders on a blocked field
are silently skipped at dispatch (FE-07), and `infrastructureFieldGate` only has
a status/gate consumer — work-order creation does not reject. The field-wide
pasture gate also treats any failed infrastructure kind (not only
access/drainage) as a pasture block.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Blocking predicate | pass | source-verified | `infrastructureBlocksField` (1438–1448): `failed === true && kind in DRAINAGE_ASSET_KINDS (ditch, culvert, lane, field_entrance) && (fieldId === fieldId || fieldId === undefined)` |
| Kind-scoped failure list | pass | source-verified | `failedInfrastructureKinds` (1425–1436) returns the failed kinds for a field (including unscoped assets) |
| Structured gate | pass | source-verified | `infrastructureFieldGate` (`infrastructure-service.ts` 316–349) names `failedAssetIds`, `failedKinds`, `scope: 'field' ‖ 'unscoped'`, `code: FIELD_BLOCKED_BY_FIELD_ENTRANCE`, `enablingTool: 'repair_infrastructure_asset'` |
| Scheduler active-order pause | pass | source-verified | `scheduler/index.ts` 982–1005: pauses an active order (`pauseWorkOrder(..., 'weather', 'field blocked by <kinds> asset(s) <ids> (<scope>)')`), emits `FIELD_BLOCKED_BY_*` with `enablingTool` | 
| Scheduler queued dispatch | partial | source-verified | 1240–1270: queued order on a blocked field `continue`s silently — no pause, notice or rejection (FE-07) |
| Scheduler auto-resume | pass | source-verified | 1835 and 1913: resume and breakdown-recovery loops also re-check `infrastructureBlocksField`, so a repaired entrance lets the order resume |
| Irrigation gate | pass (scope) | source-verified | `field-work-irrigation-gates.ts` 40–58 gates only `well`/`pump`; it does not block irrigation on a failed entrance (an entrance is not an irrigation asset) |
| Housing / pasture | pass (broader) | source-verified | `housing.ts#validatePastureAssignment` (589–596) calls `failedInfrastructureKinds` and refuses `PASTURE_ASSET_FAILED` with `repair_infrastructure_asset`; it blocks for any failed infrastructure kind in scope, not just access/drainage |
| Clear on repair | pass | source-verified | `repairInfrastructureAsset` sets `failed: false`, calls `applyInfrastructureServiceDerates`; `infrastructureBlocksField` reads `failed` and returns false immediately after |
| Specific rejection | partial | source-verified | active order: specific reason; queued order: silent skip (FE-07); direct field-work creation tools do not gate on the block, so the order is created as `queued` |
| Settled/durable | pass | source-verified | pause reason/status and the failed flag persist | 

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | no dedicated block tool; read through `get_infrastructure_status` (`blockingCode`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool`), observation `assetWatch` and scheduler notices | source-verified |
| Engine gate | `infrastructure-assets.ts#infrastructureBlocksField`, `#failedInfrastructureKinds`; `infrastructure-service.ts#infrastructureFieldGate` | source-verified |
| Scheduler caller | `scheduler/index.ts` 982–1005 (active), 1265 (queued), 1835 / 1913 (auto-resume) | source-verified |
| Work-order state | `pauseWorkOrder` sets `status: 'paused_weather'`, `pausedReason` (includes ids/kinds/scope), `pausedDay`, `pausedYearIndex`; `resumeWorkOrder` clears it | source-verified |
| Housing caller | `housing.ts` 589 (`validatePastureAssignment`), `tools/registry/housing.ts` uses the validated path; `housing.ts` 470 counts failed barns for housing capacity | source-verified |
| Observation/alert | `FIELD_BLOCKED_BY_FIELD_ENTRANCE` notice on active-order pause; `get_infrastructure_status` gate payload; `assetWatch` row `serviceState: 'blocked'`, `affects: ['field_access']`, `enablingTool: 'repair_infrastructure_asset'` | source-verified |
| Ledger/NAV | no cash at block; NAV is already written down by the failure | source-verified |
| Exact source symbols | `infrastructureBlocksField`, `failedInfrastructureKinds`, `infrastructureFieldGate`, `DRAINAGE_ASSET_KINDS`, `pauseWorkOrder`, `resumeWorkOrder`, `validatePastureAssignment` | source-verified |

## Notes

- An unscoped `field_entrance` (`fieldId === undefined`) blocks every field; a
  field-scoped one blocks its own field only. The status gate reports
  `scope: 'unscoped'` when any blocking asset has no field.
- The block is evaluated before machine/operator dispatch, so a failed entrance
  stops field work even when a healthy machine is available.
- No separate `field_entrance` work-order creation gate exists; the first
  agent-visible refusal for an already-active order is the scheduler pause. A
  queued order is skipped with no emitted notice (FE-07).

## Evidence class

`source-verified`. No runtime probe was run.
