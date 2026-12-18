# Stage 4: Field blocking and work gating

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. A failed ditch with a matching `fieldId` or no field scope is the blocking asset.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `infrastructureFieldGate` / `infrastructureBlocksField` are live helpers; the Enabling tool is named in rejection data. |
| Reachable | PASS | A failed drainage-kind asset on the field or unscoped is sufficient; repair is the activation path. |
| Executed | PASS | Scheduler pauses work orders through these helpers at four call sites. |
| Effective | PASS | Blocked work orders are paused with a specific reason and `FIELD_BLOCKED_BY_DITCH` code; repair clears it. |
| Observable and recoverable | PASS | Gate data names failed asset ids, kinds, scope and `repair_infrastructure_asset`; status tool mirrors it. |
| Settled and durable | PASS | Paused order state persists; invariants validate the seam. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** No dedicated "block" tool; the gate is enforced in the scheduler and in work-order/status readers. `get_infrastructure_status` publishes `blockingCode`/`failedAssetIds`/`failedKinds`/`scope`/`enablingTool` for a field-scoped asset (`tools/registry/infrastructure.ts:453–466`).
- **Registration / availability predicate.** `infrastructureFieldGate` (`infrastructure-service.ts:302`) and `infrastructureBlocksField` (`infrastructure-assets.ts:1247`) filter on `DRAINAGE_ASSET_KINDS` = `ditch|culvert|lane|field_entrance` (infrastructure-service.ts:164) and `asset.fieldId === fieldId || asset.fieldId === undefined`.
- **Handler / engine mutation.** The scheduler pause: `engine/scheduler/index.ts:969–994` pauses an order when `infrastructureBlocksField(state, order.fieldId)` and emits `infraGate.code` (`FIELD_BLOCKED_BY_DITCH`) with `enablingTool: repair_infrastructure_asset` and a reason naming ids/kinds/scope. Further gate sites at 1250, 1812, 1890. `housing.ts:589` uses `failedInfrastructureKinds` for pasture/fence gates; `tools/registry/field-work-irrigation-gates.ts:40` uses it for failed well/pump only — not ditch (ditch blocks via the scheduler gate, as intended).
- **Scheduler / Night caller.** `runScheduler`/`runTick` is the live caller; no separate Night caller for the field gate.
- **Persisted state and invariants.** `workOrders[]` paused with `pausedReason`; asset `failed` stamp persists; `assertInfrastructureState` validates the failure.
- **Observation / alert.** `projectAssetWatch` (`observe-views.ts:2597–2613`) maps a failed ditch to `blocked` + `repair_infrastructure_asset`; a paused order that names the failed asset links the row to `resume_work_order`.
- **Ledger / NAV settlement.** No direct cash post; blocked field work forgoes production/settlement, which is the intended consequence.
- **Evidence class.** source-verified.

## Entity-specific checks (ditch)

- A failed ditch with `fieldId` matching the order's field, or with no `fieldId` (farm-wide scope), blocks work: confirmed at `infrastructureBlocksField` (1251–1256) and `infrastructureFieldGate` (306–311).
- `fieldInfrastructureKinds` (1234) names the failed kinds for service-specific consumers; only drainage kinds gate field work (barns, bins, pumps, generators gate their own services — `infrastructureFieldGate` mirrors this).
- Rejection is specific (`FIELD_BLOCKED_BY_DITCH`, ids/kinds/scope) and non-destructive (order paused, not deleted); it clears when `repairInfrastructureAsset` sets `failed:false` (Stage 5/10).
- Out-of-scope note: failed well/pump gates in `field-work-irrigation-gates.ts` are separate seams; a ditch does not gate irrigation through that helper.

## Resolved since prior audit

- Confirmed current: the failed-asset field block names ids/kinds with `repair_infrastructure_asset` in `scheduler/index.ts:977–994`. No new finding.

## Findings

- No stage-specific finding. Dispatcher-level clearing of a paused order after repair was not runtime-probed.

Back to the [pack index](README.md).
