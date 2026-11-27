# Stage 06 — Interaction with the enterprise it serves

**Verdict: Partial — drainage service seam live, but only for fields with tile drainage.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Live consumer of ditch condition | `infrastructure-service.ts#drainageAssetServiceFactor:197-210` → `applyInfrastructureServiceDerates:219-235` writes `field.drainage.assetServiceFactor` → `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:178-196` multiplies by it | Live read: a failed ditch derates tile drainage by `INFRASTRUCTURE_SERVICE_DERATES.ditch = 0.45` | S |
| `structureProvidesService` only for barn/shed | `infrastructure-assets.ts#structureProvidesService:684-688`; callers `housing.ts:185`, `machinery-logistics.ts:1109` | No ditch consumer through this helper | S |
| `failedStorageSpoilageFactor` only for bin/silo | `infrastructure-assets.ts:700-719` | No ditch consumer | S |
| Notice-only failure? | No — condition reaches persisted `field.drainage.assetServiceFactor` and real drainage mm/day | Not a notice-only seam | S |

## Complete trace

- **Handler / mutation**: every asset mutation calls `applyInfrastructureServiceDerates` (`addInfrastructureAsset:275`, `inspect:451`, `repair:543`, night:1447, weather damage:836, flood:1257).
- **Scheduler / Night caller**: `agronomy-field-weather.ts` reads drainage daily; `tile-drainage.ts` consumer live.
- **Persisted state / invariants**: `field.drainage.assetServiceFactor`; `get_drainage_status` publishes it (`infrastructure.ts:864`).
- **Observation / alert**: `get_infrastructure_status.serviceFactor` (`infrastructure.ts:355-362`) and `get_drainage_status.infrastructureServiceFactor`.
- **Finding INF-03 (Medium)**: `applyInfrastructureServiceDerates` skips fields where `field.drainage === undefined` (`infrastructure-service.ts:224-226`). A ditch registered on an untitled field (no tile drainage seam) therefore changes no persisted service state — only notices and the field-work gate. Fix: add a general `field.infrastructureServiceFactor` seam consumed by trafficability/field-access reads, or require `fieldId` to reference a tiled field at registration.
- **Positive regression**: a failed ditch on a tiled field reduces `effectiveDrainageCoefficientMmPerDay` to 45% of healthy; repair restores it.
- **Negative regression**: no field-asset match leaves other fields' drainage factors unchanged.
- **Evidence class**: S; no runtime probe.
