# Stage 06 — Interaction with the enterprise it serves

**Verdict: Partial — drainage derate 0.55 live on tiled fields only (CUL-03).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Live consumer of culvert condition | `infrastructure-service.ts#drainageAssetServiceFactor:197-210` → `applyInfrastructureServiceDerates:219-235` → `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:178-196` | Failed culvert derates tile drainage to `INFRASTRUCTURE_SERVICE_DERATES.culvert = 0.55` (`infrastructure-service.ts:151`) | S |
| `structureProvidesService` only barn/shed | `infrastructure-assets.ts:684-688`; callers `housing.ts:185`, `machinery-logistics.ts:1109` | No culvert consumer | S |
| `failedStorageSpoilageFactor` only bin/silo | `infrastructure-assets.ts:700-719` | No culvert consumer | S |
| Notice-only failure? | No — persisted `assetServiceFactor` changes drainage mm/day | Real service state | S |

## Complete trace

- **Handler / mutation**: every asset mutation calls `applyInfrastructureServiceDerates`.
- **Night caller**: `agronomy-field-weather.ts` consumes drainage daily.
- **Observation / alert**: `get_drainage_status.infrastructureServiceFactor` (`infrastructure.ts:864`), `get_infrastructure_status.serviceFactor`.
- **Finding CUL-03**: `applyInfrastructureServiceDerates` skips fields with `field.drainage === undefined` (`infrastructure-service.ts:224-226`) → no persisted service consequence from a failed culvert on an untitled field. Fix: general `field.infrastructureServiceFactor` seam or require tiled field at registration.
- **Positive regression**: failed culvert on tiled field → 55% drainage coefficient; repair restores 100%.
- **Negative regression**: unrelated fields keep factor 1.
- **Evidence class**: S; no runtime probe.
