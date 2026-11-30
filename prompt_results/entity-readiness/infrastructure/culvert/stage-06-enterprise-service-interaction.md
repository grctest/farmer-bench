# Stage 6 — Interaction with the enterprise it serves (`culvert`)

Verdict **Partially functional** (tiled fields only). Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Derate authority | `INFRASTRUCTURE_SERVICE_DERATES.culvert = 0.55` (`infrastructure-service.ts:153-169`) | Pass |
| Persisted write | `applyInfrastructureServiceDerates` (226-242) only for `field.drainage !== undefined` | Fail (CUL-07) |
| Consumer | `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:187`) | Pass (tiled only) |
| Barn/storage seams | `structureProvidesService`/`failedStorageSpoilageFactor` exclude culvert | Confirmed absent |

**Complete trace**: `register_infrastructure_asset {fieldId}` and `get_drainage_status` expose the seam → service factor derives from persisted condition/failure via `infrastructureKindFactor` and `drainageAssetServiceFactor` (204-217) → every inventory mutation calls `applyInfrastructureServiceDerates`, but only fields with a `drainage` record receive `assetServiceFactor` → tile drainage consumes that factor → invariants bound drainage state → status tool publishes `serviceFactor`/`serviceAvailable`; drainage status publishes tiled coefficients → no cash/NAV posting for this service itself. The power bucket `extendedSystems.power.availabilityFactor` has no producer and is not credited.

**Finding**: CUL-07 (Medium) — no persisted consequence for an untiled field.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`. No dispatcher probe, live provider, `bun test` or full suite was run.
