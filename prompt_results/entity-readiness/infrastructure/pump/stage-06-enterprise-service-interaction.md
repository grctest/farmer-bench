# Stage 06 — Interaction with the enterprise it serves — pump

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Condition-derived service factor is live | source-verified | infrastructure-service.ts:110-138 `infrastructureServiceFactor` |
| Per-kind failure floor published | source-verified | infrastructure-service.ts:147-162 `INFRASTRUCTURE_SERVICE_DERATES` |
| One live consumer changes persisted state | source-verified | see trace below |

## Trace

waterSystemStatus reads pumpServiceFactor = infrastructureKindFactor(state,'pump') and failedPumpAssetIds (water-operations.ts:222-247); supplyL is scaled by that factor and forced to 0 when it reaches 0. waterSystemStatus is live via livestock-tick.ts:373 and tools/livestock/registry-livestock.ts:1668. Separately, field-work-irrigation-gates.ts:46 reads failedInfrastructureKinds(state, field.id) to refuse irrigate_field / schedule_irrigation / schedule_fertigation when a failed pump has no field scope or a matching fieldId. INFRASTRUCTURE_SERVICE_DERATES.pump = 0, so a failed pump is a full service loss (infrastructure-service.ts:160).

`structureProvidesService` (infrastructure-assets.ts:684-688) is only called for structures (`tools/registry/housing.ts:185`, `machinery-logistics.ts:1109`) and `failedStorageSpoilageFactor` (:700-719) only for a linked `grain_bin`/`silo` (`market-system.ts:388`, `tools/registry/storage.ts:1563`). Neither is the consumer for `pump`; the consumer above is distinct. Service changes are consumed from persisted asset condition/failure state, not a caller label.

No runtime probe.
