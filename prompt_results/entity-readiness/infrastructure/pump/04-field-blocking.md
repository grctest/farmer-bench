# Stage 4: Field blocking and work gating

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | gate helpers and tool rejection codes are registered/reached through live consumers |
| Reachable | PASS | `assertIrrigationOrderGates` runs on `irrigate_field`/`schedule_irrigation`/`schedule_fertigation`; helper gate reads persisted failed assets |
| Executed | PARTIAL | new irrigation orders are blocked; an already-dispatched order is not blocked at settlement (`PU-ACTIVE-IRRIGATION-BLOCK`) |
| Effective | PARTIAL | stock water and NAV change; active-order irrigation water still books under a "blocked" notice |
| Observable and recoverable | PASS | `IRRIGATION_ASSET_FAILED` names ids/kinds and `repair_infrastructure_asset`; clears on repair |
| Settled and durable | PASS | gates are pure reads of persisted `failed`; repair clears the gate |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` invoke `assertIrrigationOrderGates` via `src/farmbench/tools/registry/field-work.ts#...` (line 483) and `src/farmbench/tools/registry/crop-animal-expansion.ts#...` (lines 325, 358).
- **Availability predicate:** gate runs only for `effectData.kind === 'irrigate_field'` on a valid field (field-work-irrigation-gates.ts#31–39).
- **Handler:** `assertIrrigationOrderGates` reads `failedInfrastructureKinds(state, field.id)`; when `well` or `pump` is failed it returns code `IRRIGATION_ASSET_FAILED` with `failedAssets`, `failedAssetIds`, `enablingTool:'repair_infrastructure_asset'` (lines 40–60), and does not book water rights/setbacks.
- **Engine mutation:** none in the gate itself; it returns the created order unchanged on success and a structured rejection on failure. A failed pump on a field with no `fieldId` is in scope for every field (`failedInfrastructureKinds` matches `asset.fieldId === fieldId || undefined`).
- **Scheduler/Night caller:** `applyPumpDependentOrderExposure` (infrastructure-assets.ts#2799–2837) re-checks `pumpDependentOrdersGate` at Night for active/reserved `irrigate_field` orders and emits `PUMP_DEPENDENT_ORDER_BLOCKED` at most once per field/day. The scheduler's work-order execution/resume gates (index.ts#969–994, 1809–1820, 1887–1896) call `infrastructureBlocksField`, which blocks only `DRAINAGE_ASSET_KINDS` — **pump is excluded by design** (`infrastructureFieldGate` comment, infrastructure-service.ts#299–301).
- **Persisted state and invariants:** gates read `asset.failed` from persisted `InfrastructureAssetState`; no synthetic caller values.
- **Observation/alert:** `get_infrastructure_status` returns `blockingCode`/`failedAssetIds`/`failedKinds`/`scope` from `infrastructureFieldGate` for field-scoped assets; the watch maps pump to the water affect (`ASSET_WATCH_AFFECTS_BY_KIND`).
- **Ledger/NAV settlement:** a blocked new order posts no water/energy; repair reopens the gate (Stage 5/9).
- **Exact source symbols:** `failedInfrastructureKinds`, `assertIrrigationOrderGates`, `pumpDependentOrdersGate`, `applyPumpDependentOrderExposure`, `infrastructureBlocksField`, `infrastructureFieldGate`, `PUMP_DEPENDENT_ORDER_BLOCKED_CODE`.
- **Evidence class:** source-verified.

## Entity-specific checks

- A failed pump with a matching `fieldId` **or no field scope** is in scope for `failedInfrastructureKinds` and `pumpDependentOrdersGate` (both use the `undefined`-matches-any rule).
- Rejection is specific (`IRRIGATION_ASSET_FAILED` / `PUMP_DEPENDENT_ORDER_BLOCKED`) and non-destructive; it clears when `repairInfrastructureAsset` sets `failed:false`.
- **Gap:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (lines 1726–1894) re-checks only burst pipe, water right and well capacity at settlement — never pump/well infrastructure assets. An order already active when the pump fails still books water, while the Night notice claims it "is blocked."

## Findings

- `PU-ACTIVE-IRRIGATION-BLOCK` **Medium** — failed-pump block for already-dispatched irrigation orders is notice-only, and the notice overstates the enforced reality. Exact fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](../README.md).
