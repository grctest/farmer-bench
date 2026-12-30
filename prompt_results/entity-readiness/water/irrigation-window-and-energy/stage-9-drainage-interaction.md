# Stage 9 — Drainage interaction

**Prompt scope.** Verify `tileDrainageForSoilWater`, `drainedWaterloggingFactor`,
`drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay` (blowout ×0.15, blocked outlet
×0.25) and `setDrainageOutlet` change the same field water state the right irrigates, so
over-irrigation and blocked drainage compound rather than cancel silently.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Drainage coefficient | `design × condition × (blowout ? 0.15 : 1) × (outletBlocked ? 0.25 : 1) × outletControl × assetServiceFactor` | `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | source-verified |
| Soil drainage | `tileDrainageForSoilWater` takes surplus over `fieldCapacity × (1 − retention)` and caps by the effective coefficient | `engine/tile-drainage.ts#tileDrainageForSoilWater` | source-verified |
| Sole writer | `soil.ts#updateSoilWithFlux` is the single writer of drainage to soil water (called from `agronomy-field-weather.ts#settleFieldWeatherAndSoil`) | `engine/soil.ts`, `engine/agronomy-field-weather.ts` | source-verified |
| Retention | `controlledDrainageRetention` holds a bounded share for controlled outlets | `engine/water-operations.ts#controlledDrainageRetention` | source-verified |
| Outlet tools | `manage_water_ops action=outlet|block|unblock` → `setDrainageOutlet` / `setDrainageBlocked` → `setOutletBlocked` | `tools/registry/water-operations.ts`, `engine/water-operations.ts` | source-verified |
| Waterlogging factor | `drainedWaterloggingFactor` lowers the wetness penalty and reaches settlement (`agronomy.ts`, spatial health) | `engine/tile-drainage.ts#drainedWaterloggingFactor` | source-verified |
| Trafficability | `drainageTrafficabilityGain` feeds `tileReopensField`, which `agronomy.ts` uses for the trafficability gate | `engine/tile-drainage.ts`, `engine/agronomy.ts` | source-verified |
| Observation | `get_drainage_status` publishes `effectiveDrainageMmPerDay`, `outletBlocked`, `outletControl`, `retentionPct`, `blowoutProbability`, `enablingTool`; observation exposes tile blowout notices | `tools/registry/infrastructure.ts`, `observe-alerts.ts` | source-verified |
| Invariants | `field.drainage` schema-checked by `assertFieldDrainage` before every helper | `engine/tile-drainage.ts` | source-verified |

## Interaction

Both systems write `field.soil.waterMm`: irrigation adds `effectiveMm` (capped at field capacity) and
drainage subtracts the excess above field capacity (with retention). A blocked outlet or blown tile cuts
the coefficient to 0.25/0.15, so a saturated over-irrigated field stays wetter → higher
`waterStress`/WFPS → lower quality, while the water right and energy bill still charge the full pumped
volume. The two effects therefore compound through the shared `soil.waterMm` pool and the
`drainedWaterloggingFactor` penalty rather than cancelling.

## Result

**Pass.** The drainage seam mutates the same persisted field water state and is visible through
`get_drainage_status` and the blowout alerts. No runtime probe executed.
