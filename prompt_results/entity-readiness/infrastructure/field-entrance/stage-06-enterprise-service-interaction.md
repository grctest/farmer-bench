# Stage 06 — Interaction with the enterprise it serves

**Verdict: Partial — drainage derate 0.8 live on tiled fields only (ENT-03).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Live condition consumer | `infrastructure-service.ts#drainageAssetServiceFactor:197-210` → `applyInfrastructureServiceDerates:219-235` → `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:178-196` | Failed field entrance derates drainage to `INFRASTRUCTURE_SERVICE_DERATES.field_entrance = 0.8` (`infrastructure-service.ts:153`) | S |
| `structureProvidesService` only barn/shed | `infrastructure-assets.ts:684-688`, callers `housing.ts:185`, `machinery-logistics.ts:1109` | No entrance consumer here | S |
| `failedStorageSpoilageFactor` only bin/silo | `infrastructure-assets.ts:700-719` | No entrance consumer | S |
| Work-order interaction | `scheduler/index.ts:828,1073,1433,1491` blocks work orders on failed assets | Real work-order blocker | S |

## Complete trace

- **Handler / mutation**: every asset mutation reapplies service derates.
- **Night caller**: `agronomy-field-weather.ts` reads drainage daily.
- **Observation / alert**: `get_drainage_status.infrastructureServiceFactor` (`infrastructure.ts:864`), status `serviceFactor`.
- **Finding ENT-03**: fields without `field.drainage` are skipped (`infrastructure-service.ts:224-226`), so a failed entrance on an untiled field has no persisted service effect beyond the work gate. Fix: general `field.infrastructureServiceFactor` or require tiled field.
- **Positive regression**: failed entrance on tiled field → 80% drainage coefficient and blocked work; repair restores both.
- **Negative regression**: unrelated fields unchanged.
- **Evidence class**: S; no runtime probe.
