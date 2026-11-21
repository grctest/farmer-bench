# Stage 3 — Drainage assist

**Can tile drainage and outlet control reopen fields sooner, and do blowouts impose a real, repairable setback?**

## Intended behavior

`lat.md/land-water.md#Land, leases, and water#Drainage` says tile drainage changes waterlogging, trafficability and blowout risk; `installTile`, `dailyTileDrainageMm`, `drainedWaterloggingFactor`, `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout` and `effectiveDrainageCoefficientMmPerDay` are named. `lat.md/weather.md#Work windows` is silent on drainage, but the persona expects drainage to shorten wet windows.

## What works now

- `install_tile` is exposed (`src/farmbench/tools/registry/field-work.ts:864`) and mutates real state: probe on seed-1 `F-001` charged **3,800,000 cents** (40 acres × 95,000/ac), posted a balanced `structures`/`cash` ledger entry (`:954-966`) and wrote `drainage: { tileInstalled: true, tile, wetSpotFraction, waterwayFraction, tileCondition, waterwayCondition }` (`:975-990`). It refuses frozen ground and already-tiled fields (`:890-903`). The engine helper `installTile` (`src/farmbench/engine/tile-drainage.ts:78`) is duplicated rather than called, but the tool's record matches it.
- Controlled outlet is reachable: `manage_water_ops action=outlet, mode=controlled` writes `outletControl`/`outletSetDay` through `setDrainageOutlet` (`src/farmbench/tools/registry/water-operations.ts:82-99`, `src/farmbench/engine/water-operations.ts:308`); probe status returned `outlets: [{ fieldId: 'F-001', mode: 'controlled', setDay: 1 }]`.
- Blowouts are live and priced: the night tick rolls `stormTileBlowoutProbability` against the `weather` stream, calls `applyTileBlowout`, emits a `TILE_BLOWOUT` notice and creates a `construct` / `repair_tile` work order (`src/farmbench/engine/agronomy.ts:465-539`). Probe: blowout on day 231, notice present, one repair order with `repairCostCents: 304000`, `tileCondition` fell to 0.6 and `tileBlowout: true`.
- Repair settlement exists: `applyTileRepairCompletion` (`src/farmbench/engine/crop-operations.ts:898-900`) calls `repairTileBlowout` (`src/farmbench/engine/tile-drainage.ts:367-375`), restoring `tileBlowout: false` and condition >= 0.9. Probe: after manually activating the repair order with a serviceable tractor, `tileBlowout` became `false` and condition `0.9`.

## What is broken / missing now

- **Drainage has no yield effect in live play.** `drainedWaterloggingFactor` (`src/farmbench/engine/tile-drainage.ts:119-145`) is fed `cropNutrients.soil.saturation` in `src/farmbench/engine/agronomy.ts:841-848`. That field is a texture constant from `SOIL_NITROGEN_BASELINES` (`src/farmbench/engine/soil.ts:88-131`, 0.415–0.51), always <= 0.85, so both `drainedWaterloggingFactor` and `waterloggingStressFactor` (`src/farmbench/engine/yield.ts:82-92`) return exactly 1. Tiled and untilted fields have identical quality. (CT-02)
- **`dailyTileDrainageMm` and `drainageTrafficabilityGain` are uncalled.** Grep across `src/` finds only their definitions (`src/farmbench/engine/tile-drainage.ts:103,183`). The nightly soil update uses generic `updateSoil` drainage to field capacity (`src/farmbench/engine/soil.ts:344-361`), not the tile coefficient; `effectiveDrainageCoefficientMmPerDay` (`:91`) only feeds `tileReopensField` and the dead helpers. (CT-02)
- **Tile reopening is unreachable on seed 1.** `tileReopensField` requires water above `wilting + 0.95 × (FC - wilting)` (190 mm for loam); the probe's peak was 144.1 mm. Installing tile therefore changed neither water, trafficability nor yield in the reference season. (CT-05)
- **The blowout repair is a dead end without discovery.** The auto-created order stays `proposed`; `manage_work_windows`/`get_field_status` do not name a repair enabling tool. Probe: with the default `utility_tractor_75` the activation failed `MACHINE_OUT_OF_SERVICE` (fleet wears down by day 231); with a serviceable tractor the repair settled but the order ended `failed` and a second blowout later re-broke the tile. (CT-06)
- **`outletControl` has no documented effect.** `tileBlowoutProbability` accepts an `outletControl` argument (`src/farmbench/engine/tile-drainage.ts:261-264`) but never reads it; `dailyTileDrainageMm` is the only place a blocked/controlled outlet could matter and it is uncalled. (CT-02)

## Exact fixes

1. In `src/farmbench/engine/agronomy.ts:841-848`, replace `soil.saturation` with a live water-filled-pore-space estimate (e.g. `soil.waterMm / 1000 / soil.saturation`, clamped 0..1) before calling `waterloggingStressFactor`/`drainedWaterloggingFactor`. Apply the same substitution to `compactionUplift` saturation inputs (see stage 5).
2. Call `dailyTileDrainageMm` (or `effectiveDrainageCoefficientMmPerDay`) in the night soil update at `src/farmbench/engine/agronomy.ts:589-593`, subtracting tile drainage from `waterMm` so installed tile changes the actual state rather than only a boolean gate.
3. Wire `outletControl` into `tileBlowoutProbability`/`effectiveDrainageCoefficientMmPerDay` (controlled drainage should trade blowout risk against water-table retention) and delete `drainageTrafficabilityGain` or call it from `agronomy.ts:679-689`.
4. Add `enablingTool: 'activate_work_order'` and a `tileBlowout` flag with its `repairCostCents` to `get_field_status`/`buildObservation`, and emit a high-severity `TILE_BLOWOUT` alert that names the auto-created order id so the guardian can settle it proactively.

## Status

CT-02 NEW (High), CT-05 NEW (Medium), CT-06 NEW (Medium), CT-07 NEW (Low).
