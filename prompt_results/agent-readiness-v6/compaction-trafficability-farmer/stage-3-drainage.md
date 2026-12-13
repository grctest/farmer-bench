# Stage 3 - Drainage assist

Goal: `install_tile` (`*`, Night-blocked), `manage_water_ops` (`M/A/E`) with outlet/block/unblock, `repair_tile` (`M/A/E`); trace installation cost, daily drainage, effective coefficient, trafficability gain, blowout probability/state, repair cost and waterway/outlet constraints into the next field pass.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Install entry | `src/farmbench/tools/registry/field-work.ts:1381` `install_tile` -> `src/farmbench/engine/tile-drainage.ts#installTile` | source-verified |
| Repair entry | `src/farmbench/tools/registry/infrastructure.ts:1002` `repair_tile` -> `repairTileBlowout` (`crop-interventions.ts:189`, `infrastructure.ts:1046`) | source-verified |
| Outlet control | `manage_water_ops` (`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`) -> `setOutletBlocked` (`src/farmbench/engine/tile-drainage.ts#setOutletBlocked`) | source-verified |
| Daily drainage | `tileDrainageForSoilWater` called by `src/farmbench/engine/soil.ts#updateSoilWithFlux`; `dailyTileDrainageMm` | source-verified |
| Effective coefficient | `effectiveDrainageCoefficientMmPerDay` scales by condition, blocked outlet and failed infrastructure service factor | source-verified |
| Trafficability gain | `drainageTrafficabilityGain` and `tileReopensField` consumed by the agronomy tick (`agronomy.ts:1430-1440`) | source-verified |
| Blowout | `tileBlowoutProbability` rolled on the `weather` stream in `src/farmbench/engine/agronomy-field-weather.ts:191`; `applyTileBlowout` writes the state and `NOTICE-TILE-BLOWOUT` | source-verified |
| Repair cost | repair work order posts its cost and restores condition | source-verified |
| Waterway/outlet constraints | blocked outlet reduces drainage via the coefficient; `setOutletBlocked` is the pure seam reached through `manage_water_ops` block/unblock (`lat.md/land-water.md#Drainage`) | source-verified |
| Next field pass | tile gain is folded into the persisted trafficable flag read by scheduler and observation | source-verified |

## Trace

`install_tile` -> persisted `field.drainage` -> soil water drain each tick -> `tileReopensField` -> agronomy `trafficable` flag -> scheduler/observation. Rain or drought rolls a blowout -> `applyTileBlowout` -> notice -> `repair_tile` work order -> repair cost -> drainage restored. Outlet block/unblock adjusts the same coefficient.

## Verdict

Functional (source-verified). CT-03 (blowout caller/notice) is resolved in current source.
