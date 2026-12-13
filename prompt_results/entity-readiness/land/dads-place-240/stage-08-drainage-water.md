# Stage 8 - Drainage and water interaction

**Stage question:** Do tile installation, drainage curves, blowout/repair and outlet control change `dads_place_240`'s persisted water state, and is a failure visible and repairable?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial (cost) | source-verified arithmetic |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Default system: 15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre | `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` (70-75) | source-verified | confirmed |
| Install tool is registered, refuses already-tiled and frozen ground, charges the catalog cost | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`install_tile`, 1378-1502) | source-verified | confirmed |
| Cost for dads = 240 × 95,000 = 22,800,000¢, above opening liquidity 15,000,000¢ | `#install_tile` (1448); `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` (83), `#OPERATING_LINE_CENTS` (84) | source-verified arithmetic | economic note |
| Effective coefficient derates on condition, blowout, blocked outlet, controlled retention and asset service factor | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (185-203) | source-verified | confirmed |
| Live drainage for soil water and waterlogging/trafficability factors | `#tileDrainageForSoilWater` (229-245), `#drainedWaterloggingFactor` (293-...), `#drainageTrafficabilityGain` (368-...) | source-verified | confirmed |
| Blowout probability rises with rain, slope, condition, age, blocked outlet; storm-conditioned variant | `#tileBlowoutProbability` (465-510), `#stormTileBlowoutProbability` (517-556) | source-verified | confirmed |
| A blowout degrades the run and prices repair at 8% of install | `#applyTileBlowout` (572-588), `#tileBlowoutRepairCostCents` (559-569) | source-verified | confirmed |
| Repair restores condition and clears blowout/outlet | `#repairTileBlowout` (591-599); tool `src/farmbench/tools/registry/infrastructure.ts` (`repair_tile`, 1000-1094) | source-verified | confirmed |
| Storm blowouts are rolled in the agronomy tick, emit a `TILE_BLOWOUT` notice and queue a repair work order | `src/farmbench/engine/agronomy-field-weather.ts` (164-251) | source-verified | confirmed |
| Night drainage effects are pure and applied by automation | `#drainageNightEffects` (748-788); caller `src/farmbench/engine/automation.ts#advanceDrainageNight` (287-360), `runNightAutomations` (508) | source-verified | confirmed |
| Outlet block/unblock is exposed through `manage_water_ops` | `src/farmbench/tools/registry/water-operations.ts` (89, 341-342); `#setOutletBlocked` (171-177) | source-verified | confirmed |
| Dads has no irrigation pivot feature, so `parcelSupportsIrrigation` is false | `src/farmbench/catalog/data/parcels.json` (features []); `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation` (111) | source-verified | confirmed |

## Trace

`install_tile{fieldId}` → cost 22,800,000 → cash check → ledger → `installTile` writes `drainage.tileInstalled/tile`. Night/agronomy → `effectiveDrainageCoefficientMmPerDay` → `tileDrainageForSoilWater` → `updateSoilWithFlux`; storm roll → `applyTileBlowout` + notice + repair work order → `repair_tile` (or work-order completion) posts the 1,824,000¢ repair and clears the blowout. `manage_water_ops` block/unblock throttles the outlet.

## Gaps

- Tile on dads costs 22,800,000¢, more than the 15,000,000¢ opening liquidity; economically a later-season or multi-year investment. No source defect.
