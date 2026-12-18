# Stage 4: Field blocking and work gating

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `infrastructureFieldGate` is exposed in `get_infrastructure_status` and in scheduler effects; no tool needed to "enable" the gate |
| Reachable | PASS | `DRAINAGE_ASSET_KINDS` includes `culvert`; field-scoped or unscoped failed assets match |
| Executed | PASS | scheduler pauses active orders with a specific code and enabling tool; queued dispatch skips blocked fields |
| Effective | PASS | persisted `workOrders[i].status='paused'`, `pausedReason`, `pausedDay/YearIndex`; housing and status reads refuse |
| Observable and recoverable | PASS | `FIELD_BLOCKED_BY_CULVERT`, ids/kinds/scope, `repair_infrastructure_asset` then `resume_work_order`; `PASTURE_ASSET_FAILED` for housing |
| Settled and durable | PASS | pause stamps persist across ticks; repair clears `failed` so gates reopen |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** The gate is reached through `activate_work_order` / `resume_work_order` (`tools/registry/scheduler.ts`) and through `assign_pasture` (`tools/registry/housing.ts`). `get_infrastructure_status` publishes the structured gate for discovery. No caller flag can override `infrastructureBlocksField`.
- **Registration and availability predicate.** `failedInfrastructureKinds(state, fieldId)` and `infrastructureBlocksField(state, fieldId)` filter `failed === true` assets whose `fieldId` matches or is undefined. `DRAINAGE_ASSET_KINDS = ['ditch','culvert','lane','field_entrance']` (`infrastructure-service.ts#infrastructureBlocksField` dependency), so a failed culvert blocks but a failed barn/pump/generator does not.
- **Handler.** `infrastructureFieldGate` (`infrastructure-service.ts#infrastructureFieldGate`) returns `blocked:true` with `code: 'FIELD_BLOCKED_BY_CULVERT'`, `failedAssetIds`, `failedKinds`, `scope: 'field'|'unscoped'`, `enablingTool: 'repair_infrastructure_asset'`.
- **Engine mutation.** `scheduler/index.ts:964-1000` pauses an active field order via `pauseWorkOrder(order, 'weather', reason, ...)`, emits an effect with the gate code and `enablingTool`, and tells the agent to `repair_infrastructure_asset then resume_work_order`. Queued dispatch (`:1246-1252`, `:1809-1819`) also calls `infrastructureBlocksField` and skips blocked orders. `housing.ts#pasture...` (`:589-595`) returns `PASTURE_ASSET_FAILED` + repair tool. `field-work-irrigation-gates.ts#assertIrrigationOrderGates` checks failed well/pump (a separate service, not the culvert).
- **Scheduler/Night caller.** `runScheduler` (scheduler tick slot) is the live consumer; Night failure/inspection sets the `failed` flag that the gate reads.
- **Persisted state and invariants.** Paused work orders keep `status`, `pausedReason`, `pausedDay`, `pausedYearIndex`; `assertInfrastructureState` keeps the asset id/kind/field valid; work-order invariants validate transitions.
- **Observation/alert.** `observe-views.ts#projectAssetWatch` derives `affects`/pause tool from `field blocked by ` prefix (`ASSET_WATCH_TOOL_BY_PAUSE_REASON` → `repair_infrastructure_asset`); `get_infrastructure_status` returns `blockingCode`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool`.
- **Ledger/NAV settlement.** A pause posts no cash; the blocked work order retains its booked costs, and repair reopens work without a second cash charge beyond `repairCostCents`.
- **Exact symbols.** `infrastructureBlocksField`, `failedInfrastructureKinds`, `infrastructureFieldGate`, `DRAINAGE_ASSET_KINDS`, `runScheduler`, `pauseWorkOrder`, `projectAssetWatch`.

## Entity-specific checks

- `infrastructureBlocksField` requires `failed === true`, a `DRAINAGE_ASSET_KINDS` kind and `fieldId === field || fieldId === undefined` (`infrastructure-assets.ts:1247-1257`). **source-verified**
- `failedInfrastructureKinds` / `failedInfrastructureCount` live consumers: `housing.ts:589`, `field-work-irrigation-gates.ts:40`, `scheduler/index.ts:972,1250,1812,1890`. **source-verified**
- Rejection is specific (`FIELD_BLOCKED_BY_CULVERT` with ids/kinds/scope) and non-destructive (order paused, not failed). **source-verified**
- Repair sets `failed:false`, so all three consumers clear on the next read. **source-verified**

## Findings

- No stage-specific finding. See pack-wide [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
