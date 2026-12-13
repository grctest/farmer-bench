# Stage 8 - Drainage and water interaction

**Stage question:** Do tile drainage curves, blowout/repair and Night effects change the field's persisted water state, and is a failure visible and repairable for a zoned field?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Default tile 15 m / 1.1 m / 12 mm/day / 95,000¢/acre | `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` (70-75) | source-verified | confirmed |
| Install tool charges the catalog cost and refuses already-tiled/frozen ground | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (1378-1502) | source-verified | confirmed |
| Effective coefficient derates on condition/blowout/outlet/control/service | `#effectiveDrainageCoefficientMmPerDay` (185-203) | source-verified | confirmed |
| Live drainage to soil water | `#tileDrainageForSoilWater` (229-245); `src/farmbench/engine/agronomy-field-weather.ts` (312-328) | source-verified | confirmed |
| Waterlogging and trafficability factors | `#drainedWaterloggingFactor` (293), `#drainageTrafficabilityGain` (368) | source-verified | confirmed |
| Blowout probability, degradation, 8% repair, restore | `#tileBlowoutProbability` (465), `#applyTileBlowout` (572), `#tileBlowoutRepairCostCents` (559), `#repairTileBlowout` (591) | source-verified | confirmed |
| Storm blowout is rolled, noticed and queued as a repair order | `agronomy-field-weather.ts` (164-251) | source-verified | confirmed |
| `repair_tile` posts the derived cost and clears the bound order | `src/farmbench/tools/registry/infrastructure.ts` (1000-1094) | source-verified | confirmed |
| Night effects are pure and applied by automation | `#drainageNightEffects` (748-788); `src/farmbench/engine/automation.ts#advanceDrainageNight` (287-360) | source-verified | confirmed |

## Trace

`install_tile` → drainage record → per-quarter-day `tileDrainageForSoilWater` → `updateSoilWithFlux`; storm roll → `applyTileBlowout` → notice + repair work order → `repair_tile`/completion → restored condition.

## Gaps

- None source-verified. Tile is a field-level asset; zone `drainageClass` is descriptive and does not vary the drainage coefficient, which is consistent with the field-level `FieldDrainage` contract.
