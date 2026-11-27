# Stage 3 — Tile drainage relief and field reopening

**Question:** does drainage remove water and reopen fields for work? **Verdict: broken — the water-removal helper is dead code; only yield/trafficability booleans are wired.**

## Design intent
`lat.md/land-water.md#Drainage` states that `dailyTileDrainageMm` drains fields, `drainedWaterloggingFactor` improves yield conditions, and `tileReopensField` reopens drained fields sooner. `lat.md/environmental-systems.md#Environmental readiness integration` claims "real tile drainage from `tileDrainageForSoilWater`" is live in the standard ruleset.

## What works (wired)
- `install_tile` writes a real `FieldDrainage` record and charges 95,000¢/acre (`src/farmbench/tools/registry/field-work.ts:911-971`; `src/farmbench/engine/tile-drainage.ts:50-55,93-100`).
- `drainedWaterloggingFactor(wfps, field.drainage)` is called with **dynamic** WFPS at settlement (`src/farmbench/engine/agronomy.ts:977-978`), replacing the old static-saturation argument.
- `tileReopensField(...)` is called in the trafficability recompute (`src/farmbench/engine/agronomy.ts:721-731`).
- Storm blowout → `TILE_BLOWOUT` notice → `repair_tile` work order → balanced ledger settlement is live (`src/farmbench/engine/agronomy-field-weather.ts:84-114`; `src/farmbench/engine/crop-interventions.ts:140-184`).

## What is broken for an AI agent
- **Dead helper:** `dailyTileDrainageMm` (`tile-drainage.ts:136-145`) and the "live-path seam" `tileDrainageForSoilWater` (`:153-168`) have **no production callers** (verified by source-wide grep). The documented "real tile drainage … from `tileDrainageForSoilWater`" is not true in the current codebase.
- **Flux never receives tile drainage:** `updateSoilWithFlux` supports `update.tileDrainageMm` (`src/farmbench/engine/soil.ts:466-479`), but the only live caller passes none (`src/farmbench/engine/agronomy-field-weather.ts:203-211`). Installing tile therefore does **not** lower `soil.waterMm`, WFPS, denitrification or irrigation need.
- **Relief is a no-op at observed WFPS:** `drainedWaterloggingFactor` subtracts at most 0.05 of WFPS, and `waterloggingStressFactor` returns 1 below 0.85 (`src/farmbench/engine/yield.ts:131-140`). Probe: seed-1 WFPS peaks 0.348, so tiled and untilted fields have identical physical quality.
- **Reopening is unreachable:** `tileReopensField` returns false below 2 °C and only helps when water exceeds the 0.95 PAW threshold; rain never reaches that threshold (stage 1).
- **Dead ponding helpers:** `pondDepthMmForField` (`:175-186`), `wetSpotPondingDays` (`:222-244`), `drainageTrafficabilityGain` (`:257-269`) and the `drainageNightEffects` aggregate (`:607-641`) are uncalled; `waterwaySedimentLossForField` is only used by a read tool (`src/farmbench/tools/registry/observability.ts:1090`).

## How to fix
1. In `settleFieldWeatherAndSoil`, compute `tileDrainageMm: tileDrainageForSoilWater({ field: field.drainage ?? neutralDrainage, waterMm: field.soil.waterMm, fieldCapacityMm: field.soil.fieldCapacityMm, drainageRetentionFactor: controlledDrainageRetention(...) })` and pass it into `updateSoilWithFlux` (`agronomy-field-weather.ts:203-211`). Keep undrained fields byte-identical by returning 0 when `tileInstalled !== true`.
2. Persist `drainageNightEffects(...).pondDepthMm` and feed it to trafficability/observation so the "reopens fields" claim becomes testable.
3. Add a seeded counterfactual: same rain, tiled vs control → tiled field has lower `waterMm`, lower WFPS and higher `physicalQuality`; assert the NAV/score difference. Retire or route the duplicate helpers so one drainage curve is canonical.
