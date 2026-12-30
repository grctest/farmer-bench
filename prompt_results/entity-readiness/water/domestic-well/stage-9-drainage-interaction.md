# Stage 9 — Drainage interaction

## Scope

Verify `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay` (blowout ×0.15, blocked outlet ×0.25) and `setDrainageOutlet` change the same field water state the right irrigates, so over-irrigation and blocked drainage compound rather than cancel silently.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Coefficient | `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` = `tile.drainageCoefficientMmPerDay × condition × (blowout ? 0.15 : 1) × (outletBlocked ? 0.25 : 1) × outletControlFactor × assetServiceFactor`; 0 if no tile | source-verified |
| Daily drain | `#dailyTileDrainageMm` uses the effective coefficient and clamps to available excess; `#tileDrainageForSoilWater` computes `excessMm = max(0, waterMm − fieldCapacityMm × (1 − retention))` then drains it | source-verified |
| Same water state | `src/farmbench/engine/agronomy-field-weather.ts` calls `tileDrainageForSoilWater({field: field.drainage, waterMm: field.soil.waterMm + precipitationMm, fieldCapacityMm, drainageRetentionFactor, hours: 6})` and feeds the result as `drainageMm` into `updateSoilWithFlux`, the **same** writer that applies irrigation's `field.soil.waterMm` | source-verified |
| Retention factor | `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` — only `outletControl === 'controlled'`; a wet period at/above field capacity returns 0 (release), else `min(0.6, 0.35 + min(age,30)/100)` | source-verified |
| Waterlogging | `#drainedWaterloggingFactor(wfps, field)` relieves WFPS by `0.05 × reliefShare` where `reliefShare = effectiveCoefficient / installedCoefficient`; a blowout (0.15) or blocked outlet (0.25) shrinks the relief, raising waterlogging stress | source-verified |
| Trafficability | `#drainageTrafficabilityGain(field)` derives from the effective coefficient; used by `pondDepthMmForField` and the trafficability observation | source-verified |
| Tools | `manage_water_ops action:'outlet'` → `setDrainageOutlet` (`'free' | 'controlled'`), `action:'block'|'unblock'` → `setDrainageBlocked` → `setOutletBlocked(field, blocked)`; both write `field.drainage` | source-verified |
| Repair | `repair_tile` (`tools/registry/infrastructure.ts`) clears a blowout; the `TILE_BLOWOUT` notice (agronomy-field-weather) names `repair_tile`; `blowoutProbabilityForField` seeds storms | source-verified |
| Compounding | Irrigation raises `soil.waterMm` toward field capacity; a blocked/blown-out outlet then drains `0.25×`/`0.15×` as fast on the next tick, so the field stays near saturation (higher `waterStress` → lower yield), and the `SOIL_SATURATED` gate later blocks further passes | source-verified |
| Observation | `get_field_status` exposes `drainage`, `waterFilledPoreSpace`, `trafficabilityReason`; `manage_water_ops action:status` lists outlets and alerts; `TILE_BLOWOUT` alert | source-verified |

## Gate verdicts

- **Exposed** — pass. `manage_water_ops` exposes outlet/block/unblock; `repair_tile` exposed once.
- **Reachable** — pass. `manage_water_ops` is `M/A/E`; no extra cash for `outlet`/`block`; a tile must exist to have an effect (the field's `drainage` seam).
- **Executed** — pass. Both tools write `field.drainage`; Night reads it via `effectiveDrainageCoefficientMmPerDay`.
- **Effective** — pass. Blowout/block reduce daily drainage and waterlogging relief on the same soil water the well fills.
- **Observable and recoverable** — pass. `TILE_BLOWOUT` notice and status list; `repair_tile` restores the coefficient; `unblock` restores the outlet.
- **Settled / durable** — pass. `field.drainage` persists; tile condition/blowout are field state re-validated each tick.

## Findings

- None specific to this stage. `tileDrainageForSoilWater` and irrigation both flow through `updateSoilWithFlux`, so the coupling is real rather than advisory.
