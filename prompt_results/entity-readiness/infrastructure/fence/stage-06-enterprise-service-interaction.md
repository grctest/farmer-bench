# Stage 06 — Interaction with the enterprise it serves — fence

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Condition-derived service factor is live | source-verified | infrastructure-service.ts:110-138 `infrastructureServiceFactor` |
| Per-kind failure floor published | source-verified | infrastructure-service.ts:147-162 `INFRASTRUCTURE_SERVICE_DERATES` |
| One live consumer changes persisted state | source-verified | see trace below |

## Trace

THEFT_UPLIFT_BY_ASSET.fence = 0.35 (farm-security.ts:76-78). theftExposureFactor (farm-security.ts:86-95) multiplies (1 + 0.35*(1-infrastructureKindFactor(state,'fence'))) into theftDeterrenceFactor (farm-security.ts:454), which is consumed by theftNight (finance/transfers-night.ts:173). A failed fence therefore raises realized night theft loss from persisted state; the service floor is INFRASTRUCTURE_SERVICE_DERATES.fence = 0.6 (infrastructure-service.ts:154).

`structureProvidesService` (infrastructure-assets.ts:684-688) is only called for structures (`tools/registry/housing.ts:185`, `machinery-logistics.ts:1109`) and `failedStorageSpoilageFactor` (:700-719) only for a linked `grain_bin`/`silo` (`market-system.ts:388`, `tools/registry/storage.ts:1563`). Neither is the consumer for `fence`; the consumer above is distinct. Service changes are consumed from persisted asset condition/failure state, not a caller label.

No runtime probe.
