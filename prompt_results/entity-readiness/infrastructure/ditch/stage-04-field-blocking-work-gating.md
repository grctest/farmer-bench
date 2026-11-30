# Stage 4 — Field blocking and work gating (`ditch`)

Verdict: **Fully functional**. Evidence: **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Exposed | `infrastructureBlocksField` (`infrastructure-assets.ts:985-994`); `infrastructureFieldGate` (`infrastructure-service.ts:273-297`) | Pass |
| Executed | Scheduler at `scheduler/index.ts:826-862` (now names the asset); pasture at `housing.ts:431-438`; irrigation at `field-work-irrigation-gates.ts:46-63` | Pass |
| Effective | Failed asset with matching `fieldId` **or no field scope** blocks work | Pass |
| Recoverable | Gate emits `FIELD_BLOCKED_BY_<KIND>` + `repair_infrastructure_asset`; clears on repair | Pass |

## Complete trace

- **Public tool/action + schema**: work-order/scheduling tools (`start_work_order`, `activate_work_order`, `irrigate_field`, pasture assignment); no ditch-specific schema needed.
- **Availability predicate**: `infrastructureFieldGate` mirrors `infrastructureBlocksField` so the gate cannot block where the boolean would not.
- **Handler**: scheduler pauses orders with `pauseWorkOrder(order,'weather',reason,...)`; reason lists `failedKinds`, `failedAssetIds`, `scope` when the gate is blocked (prior F-03 is now fixed).
- **Engine mutation**: order status → `paused`; no state corruption; `repair_infrastructure_asset` clears `failed` and `applyInfrastructureServiceDerates` restores service.
- **Scheduler/Night caller**: `scheduler/index.ts:833` calls `infrastructureBlocksField`; `infrastructureFieldGate` at 829 supplies the code/data.
- **Persisted state/invariants**: work-order lifecycle validated by the hub; no caller-forged field scope (field id comes from the order).
- **Observation/alert**: status tool reports `blockingCode`, `failedAssetIds`, `failedKinds`, `scope` and enabling tool for scoped assets.
- **Ledger/NAV**: no cash posting on a pause; repair posts the recorded repair cost once.
- **Exact source symbols**: `infrastructureBlocksField`, `infrastructureFieldGate`, `pauseWorkOrder`, `checkPastureCapacity`, `assertIrrigationOrderGates`.
- **Evidence class**: source-verified; runtime not re-probed.

## Finding

None open. The prior "scheduler hides the failed asset" finding is **resolved** in current source (`scheduler/index.ts:826-862`).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scheduler/index.ts#infrastructureFieldGate`, `FIELD_BLOCKED_BY_<KIND>`, `repair_infrastructure_asset`. No dispatcher probe, live provider, `bun test` or full suite was run.
