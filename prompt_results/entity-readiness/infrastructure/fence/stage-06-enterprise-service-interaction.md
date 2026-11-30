# Stage 6 — Interaction with the enterprise it serves (`fence`)

**Verdict: Fully functional** (live theft-deterrence consequence). Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: `THEFT_UPLIFT_BY_ASSET.fence = 0.35` (`farm-security.ts:76-78`): Pass. `theftExposureFactor` (86-95) multiplies via `infrastructureKindFactor`: Pass. `theftDeterrenceFactor` consumes it (`:504`) and `theftNight` prices realized loss: Pass. Status publishes `theftExposureFactor` (`:547`): Pass. Barn/storage/drainage seams exclude fence: confirmed absent (not claimed).

**Complete trace**: a failed/degraded fence lowers `infrastructureKindFactor(state,'fence')`, so `theftExposureFactor` rises toward the 2× cap → `theftDeterrenceFactor` multiplies this into realized theft loss, which `finance/transfers-night.ts#theftNight` debits (capped at cash) → repair restores condition, service factor and deterrence → no direct cash posting at inspection; the consequence appears at Night theft settlement → status tool discloses the factor and `failedPerimeterAssetIds` alerts name the fence → invariants bound the security seam. Exact symbols: `theftExposureFactor`, `infrastructureKindFactor`, `theftDeterrenceFactor`, `theftNight`, `failedPerimeterAssetIds`.

**Finding**: none. Per the prompt, this live consumer is recorded as present rather than assumed absent. The power bucket `extendedSystems.power.availabilityFactor` has no producer and is not credited.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
