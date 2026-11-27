# Stage 06 — Interaction with the enterprise it serves

**Verdict: Partial — drainage derate 0.75 live on tiled fields only (LANE-03).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Live condition consumer | `infrastructure-service.ts#drainageAssetServiceFactor:197-210` → `applyInfrastructureServiceDerates:219-235` → `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:178-196` | Failed lane derates drainage to `INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75` (`infrastructure-service.ts:152`) | S |
| `structureProvidesService` only barn/shed | `infrastructure-assets.ts:684-688`, callers `housing.ts:185`, `machinery-logistics.ts:1109` | No lane consumer here | S |
| `failedStorageSpoilageFactor` only bin/silo | `infrastructure-assets.ts:700-719` | No lane consumer | S |
| Notice-only? | No — persisted `assetServiceFactor` changes drainage mm/day | Real service state | S |
| Machinery interaction | Failed lane blocks field work via scheduler (`scheduler/index.ts` four sites), which is the real machinery blocker | Live | S |

## Complete trace

- **Handler / mutation**: every asset mutation reapplies service derates.
- **Night caller**: `agronomy-field-weather.ts` reads drainage daily.
- **Observation / alert**: `get_drainage_status.infrastructureServiceFactor` (`infrastructure.ts:864`), status `serviceFactor`.
- **Finding LANE-03**: fields without `field.drainage` are skipped (`infrastructure-service.ts:224-226`), so a failed lane on an untiled field has no persisted service effect beyond the work gate. Fix: general `field.infrastructureServiceFactor` or require tiled field.
- **Positive regression**: failed lane on tiled field → 75% drainage coefficient; repair restores 100%.
- **Negative regression**: other fields unchanged.
- **Evidence class**: S; no runtime probe.
