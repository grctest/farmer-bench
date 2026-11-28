# Stage 06 — Interaction with the enterprise it serves

Search for a live consumer of this asset's condition rather than assuming the drainage interaction exists. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Structure service | `structureProvidesService:684-688` reads condition, but live consumers are barn/shed | source-verified | not this kind |
| Spoilage | `failedStorageSpoilageFactor:700-719` only for `grain_bin`/`silo` | source-verified | not this kind |
| Service derate | `INFRASTRUCTURE_SERVICE_DERATES[kind] = 0.75` at infrastructure-service.ts:150-153 | source-verified | published |
| Persistence seam | `applyInfrastructureServiceDerates:219-235` writes only `field.drainage.assetServiceFactor` and skips fields with no `drainage` | source-verified | gap |
| General seam | no `field.infrastructureServiceFactor` producer/consumer found | source-verified | absent |

## End-to-end trace

- **Exposed**: `get_drainage_status` / `get_infrastructure_status`
- **Reachable**: derate applies only where a drainage seam exists
- **Executed**: `drainageAssetServiceFactor:197-210` multiplies live factors
- **Effective**: a tiled field's coefficient changes; an untiled field has no persisted consequence
- **Observable**: derate visible in drainage status
- **Settled / durable**: factor persisted on `field.drainage`
- **Repeatable**: repair restores factor 1

## Verdict

Partially functional — consequence exists only on tiled fields. Finding: LANE-03 (Medium, open).
