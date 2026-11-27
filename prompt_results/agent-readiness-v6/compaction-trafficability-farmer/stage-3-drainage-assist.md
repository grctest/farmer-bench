# Stage 3: Drainage assist — compaction-trafficability-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`install_tile` (`*`, mutation blocked during Night), `manage_water_ops` (`M/A/E`) with `outlet`/`block`/`unblock`, `repair_tile` (`M/A/E`): installation cost, daily drainage, effective coefficient, trafficability gain, blowout probability/state, repair cost and waterway/outlet constraints.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `install_tile` in `fieldWorkToolEntries` (`*`), `manage_water_ops` in `waterOpsToolEntries` (`M/A/E`), `repair_tile` in `infrastructureToolEntries` (`M/A/E`) | source-verified |
| Provider schema / fallback / aliases | Closed keys include `fieldId`/`field_id`, `mode`/`verb`, `drainageCoefficientMmPerDay`, `repairCostCents` | source-verified |
| Dispatcher validation | Night mutation refusal; waterway/outlet validation in water-ops | source-verified |
| Handler | `install_tile` calls `installTile` and posts cost; `manage_water_ops` blocks/unblocks outlets; `repair_tile` calls `repairTileBlowout` and charges | source-verified |
| Engine mutation | `installTile`, `setOutletBlocked`, `effectiveDrainageCoefficientMmPerDay`, `applyTileBlowout`, `repairTileBlowout` mutate `field.drainage` | source-verified |
| Scheduler / Night caller | `tileDrainageForSoilWater` is called in `agronomy-field-weather.ts`; `tileReopensField` in `agronomy.ts`; blowouts applied in `agronomy-field-weather.ts` | source-verified |
| Persisted state / invariants | `field.drainage` persists across ticks/year boundaries | source-verified |
| Observation / alert | `get_drainage_risk` publishes coefficient, blowout probability and outlet state | source-verified |
| Ledger / NAV / scoring | Installation/repair costs post once to ledger; drainage changes waterlogging quality and yield | source-verified |

## Positive path

A tiled, unblocked field drains excess water in the Night field-weather pass, reopening earlier and improving waterlogging quality.

## Negative / guard path

Blocked outlets reduce conveyance; blowouts reduce effective coefficient until repair; `drainageNightEffects` is a published aggregate with no production caller (L-59-4) — live drainage runs through `tileDrainageForSoilWater`/`tileReopensField` instead.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#install_tile
- src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries
- src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries#repair_tile
- src/farmbench/engine/tile-drainage.ts#installTile#setOutletBlocked#dailyTileDrainageMm#drainageTrafficabilityGain#drainedWaterloggingFactor#tileBlowoutProbability#applyTileBlowout#repairTileBlowout#effectiveDrainageCoefficientMmPerDay#drainageNightEffects
- src/farmbench/engine/agronomy-field-weather.ts
- src/farmbench/engine/tile-drainage.ts#tileReopensField

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-59-4 (Low)** — `drainageNightEffects` has no live caller.
