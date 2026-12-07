# Stage 4 — Field blocking and work gating

A failed pump must block dependent work with a specific, non-destructive rejection that clears on repair.

## Verdict

**Partially functional.** A failed pump blocks new irrigation orders and stock water, with named ids and `repair_infrastructure_asset`. But the block is not applied at execution time, and condition (as opposed to the `failed` boolean) is ignored by the irrigation gates.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `infrastructureBlocksField` only considers drainage kinds (ditch/culvert/lane/field_entrance), never pump | `src/farmbench/engine/infrastructure-assets.ts:1216-1226`, `DRAINAGE_ASSET_KINDS` at `infrastructure-service.ts:180-185` | source-verified |
| Scheduler pauses field work only on `infrastructureBlocksField` | `src/farmbench/engine/scheduler/index.ts:894,1157,1627,1707` | source-verified |
| `failedInfrastructureKinds` returns every failed kind scoped to the field (including pump) | `src/farmbench/engine/infrastructure-assets.ts:1203-1214` | source-verified |
| Irrigation order gate rejects when failed kinds include well/pump, naming ids and `repair_infrastructure_asset` | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| `pumpDependentOrdersGate` gates only on `asset.failed === true`, not condition | `src/farmbench/engine/infrastructure-assets.ts:2587-2620` | source-verified |
| Night exposure only appends a notice; it does not stop the bound order | `src/farmbench/engine/infrastructure-assets.ts:2720-2758` | source-verified |
| Stock water is gated by condition through `infrastructureKindFactor(state,'pump')` | `src/farmbench/engine/water-operations.ts:247-297` (269-284) | source-verified |
| Pasture assignment blocks on any failed kind and returns unregistered `enablingTool: 'repair_infrastructure'` | `src/farmbench/engine/housing.ts:515-522` | source-verified |

## Trace

- **Public tool/action:** `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` via `assertIrrigationOrderGates`; stock-water tools and herd tick via `waterSystemStatus`.
- **Registration/availability predicate:** field must exist; water system structure optional.
- **Handler:** `assertIrrigationOrderGates`, `pumpDependentOrdersGate`, `waterSystemStatus`.
- **Engine mutation:** none on rejection (non-destructive).
- **Scheduler/Night caller:** `applyPumpDependentOrderExposure` at Night; scheduler pause path.
- **Persisted state/invariants:** failed flag + field id scope.
- **Observation/alert:** `IRRIGATION_ASSET_FAILED`, `PUMP_DEPENDENT_ORDER_BLOCKED`, `PASTURE_ASSET_FAILED`.
- **Ledger/NAV settlement:** none.
- **Exact symbols:** `infrastructureBlocksField`, `failedInfrastructureKinds`, `pumpDependentOrdersGate`, `applyPumpDependentOrderExposure`, `infrastructureKindFactor`.
- **Evidence class:** source-verified.

## Notes

- Rejection clears when the asset is repaired because every gate reads the persisted `failed` flag/condition at call time.
- The pasture gate's `enablingTool` string is not a registered tool name (finding P-07).
