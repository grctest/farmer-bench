# 03 — Operation

Daily drainage, waterlogging relief and controlled outlets must change state.

## Intended behavior

`lat.md/land-water.md#Drainage`, `#Water operations` describe these mechanics.

## What works now (source-verified)

- **D-01 FIXED:** `outletControlFactor` (`src/farmbench/engine/tile-drainage.ts:6-16`) feeds `effectiveDrainageCoefficientMmPerDay` (`:117-132`) and blowout probability (`:364-367`); `manage_water_ops action=outlet` writes the setting (`src/farmbench/engine/water-operations.ts:319-355`).
- `drainedWaterloggingFactor` receives live water-filled pore space (`src/farmbench/engine/agronomy.ts:934-939`).

## What is broken or missing now

- **D-05 residual:** `dailyTileDrainageMm`/`tileDrainageForSoilWater` and `pondDepthMmForField`/`drainageTrafficabilityGain` still have no production callers, so no physical dewatering settles.

## Exact fixes

1. Wire the daily dewatering helper into the night soil update.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
