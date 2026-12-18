# Stage 4: Field blocking and work gating

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `get_infrastructure_status` publishes `blockingCode`, `failedAssetIds`, `failedKinds`, `scope` and `enablingTool` for a field-scoped asset (`registry/infrastructure.ts:453-466`). |
| Reachable | PASS | Work-order dispatch is inside the scheduler Night/tick system (`scheduler/index.ts`); failed assets gate active, queued and resume paths. |
| Executed | PASS | `infrastructureBlocksField` / `infrastructureFieldGate` consulted at `scheduler/index.ts:968,972,1250,1812,1890`; active orders are paused with a specific code. |
| Effective | PASS | `field_entrance` is one of `DRAINAGE_ASSET_KINDS`, so a failed field-scoped or unscoped entrance blocks work on a matching field; work cannot silently proceed. |
| Observable and recoverable | PASS | Pause reason names ids/kinds/scope; code `FIELD_BLOCKED_BY_FIELD_ENTRANCE`; `enablingTool: repair_infrastructure_asset`, message "then resume_work_order". |
| Settled and durable | PASS | Paused work-order state is persisted; invariants validate work-order status; repair clears the failed flag so the block lifts. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `get_infrastructure_status` (read, phase `'*'`); work-order lifecycle via `activate_work_order`, `resume_work_order`, `start_work_order` (`tools/registry/scheduler.ts:388,1312`; `registry-work-orders.ts`). No new argument schema is needed for the block.
- **Registration & availability predicate.** Gating is in `runScheduler` / Night resume, not a tool predicate; both consume current persisted `state`.
- **Handler / engine mutation.** `infrastructureBlocksField(state, fieldId)` (`infrastructure-assets.ts:1247-1257`) is true when any failed asset whose kind is in `DRAINAGE_ASSET_KINDS` has `fieldId === fieldId` or no field scope. `infrastructureFieldGate` (`infrastructure-service.ts:302-327`) returns `{blocked:true, code:'FIELD_BLOCKED_BY_<KIND>', data:{fieldId, failedAssetIds, failedKinds, scope, enablingTool:'repair_infrastructure_asset'}}`.
- **Scheduler/Night caller.** Active orders: `scheduler/index.ts:965-1001` pauses with `pauseWorkOrder(order, 'weather', reason, ...)` where reason names `failedKinds`/`failedAssetIds`/`scope`; effect code is `infraGate.code` and `enablingTool` is `repair_infrastructure_asset` with message ending "repair_infrastructure_asset then resume_work_order". Queued orders: `scheduler/index.ts:1246-1253` skip dispatch while blocked. Resume paths: `1812` and `1890` re-check the block before resuming.
- **Persisted state & invariants.** Work orders persist `status:'paused'`, `pausedReason`, day/year; `assertStateInvariants` validates work-order state (`invariants.ts`). Asset `failed` stamps validated by `assertInfrastructureState`.
- **Observation/alert.** Pause effect is published as a work-order alert; `observe.ts` surfaces paused orders with enabling tools; the asset watch attributes paused order ids to the infrastructure row (`observe-views.ts:2622-2658`).
- **Ledger/NAV settlement.** A pause posts no cash; the failed entrance is written down once through `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27-40`). Repair/re-activation posts the work-order costs normally (`postWorkOrderCosts`, `scheduler/index.ts:2127-2204`).
- **Exact source symbols.** `infrastructureBlocksField` (`infrastructure-assets.ts:1247`); `infrastructureFieldGate` (`infrastructure-service.ts:302`); `DRAINAGE_ASSET_KINDS` (`infrastructure-service.ts:164-169`); `pauseWorkOrder` (`scheduler/work-orders.ts`); `failedInfrastructureKinds` (`infrastructure-assets.ts:1234`, consumed by `housing.ts:589` and `field-work-irrigation-gates.ts:40` — the latter only checks well/pump for irrigation, correctly leaving field_entrance gating to the scheduler).

## Entity-specific checks

- A failed `field_entrance` with matching `fieldId` or with no field scope blocks work on the field — PASS (`infrastructure-service.ts:306-311`).
- Rejection is specific: `FIELD_BLOCKED_BY_FIELD_ENTRANCE`, ids/kinds/scope in the reason, `repair_infrastructure_asset` enabling tool — PASS (`scheduler/index.ts:977-999`).
- Clears on repair: `repairInfrastructureAsset` sets `failed:false` (`infrastructure-assets.ts:1018`) and re-derives service derates; scheduler resume paths re-evaluate the gate — PASS.
- The `0.8` figure is the *service floor* for a failed entrance (`INFRASTRUCTURE_SERVICE_DERATES.field_entrance = 0.8`, `infrastructure-service.ts:151`), not partial field access; field work is hard-blocked by `infrastructureBlocksField`. This is the intended split — recorded here to avoid conflating the two authorities.
- `housing.ts:589` and `field-work-irrigation-gates.ts:40` are live consumers of `failedInfrastructureKinds`; neither is a field_entrance-specific gate, so no hidden second block exists.

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- Failed-asset field block names ids/kinds with `repair_infrastructure_asset` in `scheduler/index.ts` — verified at `scheduler/index.ts:978-999` (source-verified).

Back to the [pack index](README.md).
