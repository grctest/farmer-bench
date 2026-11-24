# Stage 3 — Drainage assist

Tile and controlled outlets should reopen fields sooner.

## Intended behavior

`lat.md/land-water.md#Drainage` describes trafficability gains from tile and blowouts.

## What works now (source-verified)

- **CT-02 FIXED (partial):** `drainedWaterloggingFactor` receives live WFPS (`src/farmbench/engine/agronomy.ts:934-939`), `tileReopensField` affects `field.trafficable` (`:667-677`), and sediment loss is priced (`:716-729`).
- Outlet control now changes effective drainage (`src/farmbench/engine/tile-drainage.ts:6-16,117-132,364-367`).

## What is broken or missing now

- `tileDrainageForSoilWater`, `pondDepthMmForField`/`drainageTrafficabilityGain`, `decayTileCondition`, maintenance and yard-runoff helpers remain caller-free.

## Exact fixes

1. Wire daily dewatering and maintenance helpers into night/upkeep passes.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
