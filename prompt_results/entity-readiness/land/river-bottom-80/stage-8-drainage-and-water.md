# Stage 8 — Drainage and water interaction

## Scope

Verify `installTile`/`DEFAULT_TILE_SYSTEM` (15 m, 1.1 m, 12 mm/day, 95,000¢/acre), `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8), `drainageTrafficabilityGain` (cap 0.25), `tileBlowoutProbability`, `applyTileBlowout`/`repairTileBlowout` (8% of install), `drainageNightEffects` persist to `river_bottom_80` and a blowout is visible/repairable.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Tile design | `DEFAULT_TILE_SYSTEM` = 15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre | `engine/tile-drainage.ts` line 96 | source-verified |
| Install tool | `install_tile` (domain `field_work`, phase `M/A/E`) validates frozen ground, design bounds, funds; posts `structures`/`cash` once | `tools/registry/field-work.ts` line 1422; `tile-drainage.ts#installTile` (228) | source-verified |
| Water logging factor | `drainedWaterloggingFactor` (375) used by yield/spatial waterlogging | `tile-drainage.ts`; `engine/yield.ts#waterloggingStressFactor` | source-verified |
| Drain water | `tileDrainageForSoilWater` (311) called each agronomy flux with `tileDrainageMm` | `engine/agronomy-field-weather.ts` (~line 306) | source-verified |
| Trafficability gain | `drainageTrafficabilityGain` (450), cap 0.25 enforced by invariant | `tile-drainage.ts`; `state/invariants-extra.ts#assertDrainageState` | source-verified |
| Blowout | `tileBlowoutProbability` (556), `applyTileBlowout` (687) stamp once/season (`stampTileBlowoutSeason`, cooldown), emit `TILE_BLOWOUT` notice with `repair_tile` | `agronomy-field-weather.ts` lines 170–230; `tile-drainage.ts` | source-verified |
| Repair | `repairTileBlowout` (737) via `repair_tile` (domain operations) restores condition and charges 8% install; cooldown stays armed | `tools/registry/infrastructure.ts` line 1149; `tile-drainage.ts` | source-verified |
| Night drainage | `drainageNightEffects` (905) called by `automation.ts#advanceDrainageNight` (line 363), persisted via `decayed` | `engine/automation.ts` line 334/363 | source-verified |
| Outlet block | `setOutletBlocked` pure seam; `manage_water_ops` block/unblock; effective coefficient derated by infrastructure service factor | `water-operations.ts`; `tile-drainage.ts:252`; `infrastructure-service.ts#drainageAssetServiceFactor` | source-verified |
| Drainage status | `get_drainage_status` (domain `operations`, phase `*`, read-only) exposes condition, effective capacity, blowout odds, enabling tools | `tools/registry/infrastructure.ts` line 1035 | source-verified |
| Drainage invariant | `assertDrainageState` validates factions, tile bounds, condition ≤ 1, trafficability gain ≤ 0.25 | `state/invariants-extra.ts` line 2550 | source-verified |
| Waterway erosion | `waterwaySedimentLossKgHa` (774) | `tile-drainage.ts` | source-verified |

## Trace

- **Public tools**: `install_tile`, `get_drainage_status`, `repair_tile`, `manage_water_ops` (block/unblock outlet), `get_drainage_risk`.
- **Availability**: `install_tile` phase `M/A/E`; `repair_tile` and reads available per registry.
- **Handler → mutation**: `install_tile` writes `field.drainage` and ledger; per-tick agronomy applies `tileDrainageMm` to soil water; Night automation decays condition and persists trafficabilityGain.
- **Scheduler/Night**: `automation.ts#advanceDrainageNight` from Night automations; storm blowout rolled in the night phase tick.
- **Persisted state**: `field.drainage` (tile installed, condition, blowout, detail, lastBlowoutYearIndex).
- **Observation**: `TILE_BLOWOUT` notice, `get_drainage_status`, and `get_field_status.drainage` publish state and the `repair_tile` enabling tool.
- **Ledger/NAV**: install posts structure cost; `fieldTileNavCents` reflects tile book value in NAV; repair posts a cost.
- **Waterway/outlet**: blocked outlet and failed ditch/culvert/lane assets visible through `get_drainage_status` and named enabling tools.

## Status

**Functional in source.** Drainage design, water removal, trafficability, blowout/repair and Night effects are live and persisted; a blowout is visible and repairable. Runtime not re-probed.
