# Stage 6 — Interaction with the enterprise it serves (`lane`)

**Verdict: Partially functional** (tiled-field drainage plus live field-access block). Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: derate `INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75` (`infrastructure-service.ts:153-169`): Pass. Persisted write only for tiled fields (`applyInfrastructureServiceDerates:226-242`): Fail (LANE-07). Consumer `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:187`): Pass (tiled). Barn/storage seams exclude lane: confirmed absent. Machinery access via `infrastructureBlocksField`/scheduler: Pass.

**Complete trace**: `register_infrastructure_asset {fieldId}` / `get_drainage_status` expose the seam → factors derive from persisted condition via `infrastructureKindFactor`/`drainageAssetServiceFactor` (204-217) → every inventory mutation calls `applyInfrastructureServiceDerates`, but only fields with `drainage` receive `assetServiceFactor` → tile drainage consumes it; failed lane also blocks scheduler work orders (stage 4) → invariants bound drainage → status tool publishes `serviceFactor`/`serviceAvailable` → no cash/NAV posting for the service itself. The power bucket `extendedSystems.power.availabilityFactor` has no producer and is not credited.

**Finding**: LANE-07 (Medium) — no general persisted service factor for untiled fields.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`. No dispatcher probe, live provider, `bun test` or full suite was run.
