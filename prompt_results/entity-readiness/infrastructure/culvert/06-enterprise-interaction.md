# Stage 6: Interaction with the enterprise it serves

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | service factor is published by `get_infrastructure_status` and the asset watch |
| Reachable | PASS | every inventory mutation calls `applyInfrastructureServiceDerates` |
| Executed | PASS | failed culvert → `infrastructureKindFactor('culvert') = 0.55` → persisted `field.drainage.assetServiceFactor` |
| Effective | PARTIAL | drainage factor reaches tile coefficient → soil/yield; the parallel `field.infrastructureServiceFactor` has no live consumer (CU-GENERAL-SERVICE-DEAD-FIELD) |
| Observable and recoverable | PASS | factors and service availability published; repair restores 1 |
| Settled and durable | PASS | field factors persist in `FarmState.fields` and survive ticks |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** No dedicated "service" action; the interaction is a persisted field read. `get_infrastructure_status` publishes `serviceFactor: infrastructureKindFactor(state, kind, fieldId)` and `serviceAvailable`.
- **Registration and availability predicate.** `applyInfrastructureServiceDerates` is called by every inventory writer: registration, inspection, night failure, repair, construct, storm and flood damage, protection.
- **Handler.** `infrastructureKindFactor` combines `infrastructureServiceFactor` (0 for failed / condition ≤ 20) with `INFRASTRUCTURE_SERVICE_DERATES.culvert = 0.55`: `factor = 0.55 + 0.45 × service`, so a healthy culvert yields 1 and a failed one 0.55.
- **Engine mutation.** `applyInfrastructureServiceDerates` writes two field-level values: `field.drainage.assetServiceFactor = drainageAssetServiceFactor(...)` (product over the four `DRAINAGE_ASSET_KINDS`, culvert included) and `field.infrastructureServiceFactor = fieldInfrastructureServiceFactor(...)` (product over every asset kind present on the field).
- **Scheduler/Night caller.** `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`) multiplies its design coefficient by the persisted `field.assetServiceFactor`; `drainedWaterloggingFactor` and `drainageTrafficabilityGain` consume the effective coefficient; `agronomy.ts:1823` uses `drainedWaterloggingFactor` in physical crop quality, and `soil.ts` uses the daily drainage capacity. The general `field.infrastructureServiceFactor` is written and read only for change detection.
- **Persisted state and invariants.** Both factors live on `FarmState.fields`; `assertInfrastructureState` validates the asset side, and water/field invariants validate the drainage seam.
- **Observation/alert.** `get_infrastructure_status` and `projectAssetWatch` show condition, service state and enabling tool; a failed culvert also produces the field-block notice from stage 4.
- **Ledger/NAV settlement.** No direct posting; the economic consequence is the quality/yield delta through the agronomy path plus the NAV write-down (stage 9).
- **Exact symbols.** `fieldInfrastructureServiceFactor`, `drainageAssetServiceFactor`, `infrastructureKindFactor`, `INFRASTRUCTURE_SERVICE_DERATES`, `applyInfrastructureServiceDerates`, `effectiveDrainageCoefficientMmPerDay`, `drainedWaterloggingFactor`, `applyFieldOperationCompletion`.

## Entity-specific checks

- `structureProvidesService` is called only for barn/shed reads (`housing.ts#...`, `machinery-logistics.ts:1512`); `failedStorageSpoilageFactor` is bounded to a linked bin/silo/flower cooler (`infrastructure-assets.ts:1203-1231`, consumed in `storage.ts:2435` and `market-system.ts:631`). Neither is the culvert's service path. **source-verified**
- A live read does consume the culvert condition: `drainageAssetServiceFactor` → persisted `field.drainage.assetServiceFactor` → `effectiveDrainageCoefficientMmPerDay` → `drainedWaterloggingFactor` → `agronomy.ts#...` crop quality; it changes persisted state, not just a notice. **source-verified**
- The 0.55 failure derate is published in `INFRASTRUCTURE_SERVICE_DERATES.culvert` (`infrastructure-service.ts:149`). **source-verified**
- The derate only changes settlement for fields that have tile installed (`effectiveDrainageCoefficientMmPerDay` returns 0 without tile); for a non-tiled field the persisted general factor is the only record and has no consumer (CU-GENERAL-SERVICE-DEAD-FIELD). **source-verified**

## Findings

- [CU-GENERAL-SERVICE-DEAD-FIELD](findings-and-fixes.md#cu-general-service-dead-field) (Low).

Back to the [pack index](README.md).
