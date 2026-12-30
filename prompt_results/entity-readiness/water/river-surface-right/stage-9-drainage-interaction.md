# Stage 9 — Drainage interaction

## Result

**Functional.** Irrigation and tile drainage write the same `field.soil.waterMm`. Over-irrigation
and blocked drainage compound rather than cancel.

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Drainage coefficient | `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | pass | design × condition × blowout (0.15) × outlet blocked (0.25) × controlled outletting factor × asset service factor |
| Drain to soil | `#tileDrainageForSoilWater` | pass | `excess = waterMm − fieldCapacity × (1 − retention)`; `min(excess, dailyTileDrainageMm(field, excess, hours))` |
| Sole writer | `engine/soil.ts#updateSoilWithFlux` | pass | `tileDrainageMm` passed as `soilWeatherFlux` from `agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Waterlogging relief | `#drainedWaterloggingFactor` | pass | reduces WFPS by `0.05 × reliefShare` where `reliefShare = effective / max(1, design)` |
| Trafficability | `#drainageTrafficabilityGain` | pass | up to 0.25 gain scaled by `effective / design`; used by the trafficability and field reads |
| Outlet blocking | `#setOutletBlocked` | pass | reached through `manage_water_ops action=block|unblock` (`tools/registry/water-operations.ts`) and `engine/water-operations.ts#setDrainageBlocked` |
| Outlet control | `engine/water-operations.ts#setDrainageOutlet` / `#controlledDrainageRetention` | pass | `free`/`controlled` persist `field.drainage.outletControl`, read by `settleFieldWeatherAndSoil` and `tileDrainageForSoilWater` |
| Same water state | `applyIrrigateCompletion` writes `field.soil.waterMm` (clamped to `fieldCapacityMm`), same field that `settleFieldWeatherAndSoil` drains | pass | confirmed by reading both setters |
| Compounding | — | pass | over-application raises `soil.waterMm` → a blocked/blown tile drains ≤25 %/15 % of design → excess remains in the pool → lower WFPS/yield |

## Trace

```
irrigate_field(mm=60) → applyIrrigateCompletion: soil.waterMm += effectiveMm (clamped to FC),
  wastedWaterMm = max(0, effectiveMm − retained)
manage_water_ops(action='block', fieldId) → setDrainageBlocked → field.drainage.outletBlocked = true
Night agronomy tick → settleFieldWeatherAndSoil:
  controlledDrainageRetention(field.drainage, day, { waterMm, fieldCapacityMm })
  tileDrainageForSoilWater → effectiveDrainageCoefficient (×0.25 blocked) → excess-only drain
  → updateSoilWithFlux(precip, et0, hours=6, drainageRetentionFactor, tileDrainageMm)
  → DRAINAGE_NIGHT notice once per field/year
```

The irrigation excess therefore survives longer with a blocked outlet and drives waterlogging
stress in the same tick that consumes the crop's `waterChannel`.

## Findings referenced

None open.
