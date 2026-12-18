# Stage 9 - Drainage interaction (domestic well)

**Verdict: Functional** [source-verified]. Tile drainage and irrigation write the same field soil-water pool through the one settlement path; a blocked outlet (0.25x) or a blown run (0.15x) throttles drainage, so over-irrigation and poor drainage compound into saturation and waterlogging rather than cancelling. One engine helper (`setDrainageBlocked`) is an echo that returns unchanged state while the registry performs the actual write.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `manage_water_ops` actions `outlet`, `block`, `unblock`; `install_tile` (field_work); `repair_tile` and `get_drainage_status` (operations); `get_field_status` drainage row. |
| Reachable | pass | `outlet`/`block`/`unblock` require installed drainage and return `NOT_FOUND` with `enablingTool: 'install_tile'` otherwise. |
| Executed | pass | `setDrainageOutlet` writes `outletControl`/`outletSetDay`; the registry maps fields through `tile-drainage.ts#setOutletBlocked` for block/unblock; Night blowout writes `tileBlowout` and queues `repair_tile`. |
| Effective | pass | `effectiveDrainageCoefficientMmPerDay` feeds `tileDrainageForSoilWater`, which feeds `updateSoilWithFlux` (the sole tile-to-soil writer), and `drainedWaterloggingFactor` feeds yield conditions. |
| Observable | pass | `get_drainage_status` publishes per field tile state, condition, effective mm/day, service factor, outlet control/blocked/set day, retention %, waterway condition, blowout probability, enabling tool; `DRAINAGE_NIGHT` and `TILE_BLOWOUT` notices; `get_field_status` publishes effective drainage and blowout. |
| Settled | pass | `install_tile` prices acres x catalog rate; `repair_tile` posts the engine-derived repair cost (structures debit / cash credit) after a cash check; outlet/block/unblock are free. |
| Repeatable | pass | Outlet state persists on the field; repair clears the blowout; a second repair without a blowout returns `NO_BLOWOUT`. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `manage_water_ops` (`water`, 105.1, `M/A/E`), hand-written schema including `mode`, `field_id`/`fieldId`; `install_tile` (`field_work`, `M/A/E`); `repair_tile` (`operations`, `M/A/E`); `get_drainage_status` (`operations`, `*`). |
| Registration/availability predicate | Admitted; phases as above; no state predicates. |
| Handler | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (outlet/block/unblock); `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (install_tile); `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (repair_tile, get_drainage_status). |
| Engine mutation | `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `#setDrainageBlocked` (echo only), `#controlledDrainageRetention`; `src/farmbench/engine/tile-drainage.ts#setOutletBlocked` (the actual writer), `#installTile`, `#repairTileBlowout`, `#applyTileBlowout`; `src/farmbench/engine/soil.ts#updateSoilWithFlux`. |
| Scheduler/Night caller | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` rolls storm blowout on the `weather` stream at Night and calls `tileDrainageForSoilWater`; the agronomy system is the sole tile-to-soil writer. |
| Persisted state/invariants | `field.drainage`: `tileInstalled`, `tile`, `tileCondition`, `tileBlowout`, `outletBlocked`, `outletControl`, `outletSetDay`, `assetServiceFactor`, `waterwayCondition`, `wetSpotFraction`. `assertFieldDrainage` bounds each; `get_drainage_status` reports the persisted values. |
| Observation | `get_drainage_status`, `get_field_status`, `DRAINAGE_NIGHT`, `TILE_BLOWOUT`, `drainage:blowout:<field>` alert. |
| Ledger/NAV | install and repair post through their own tools; the water-ops actions post nothing. |
| Exact source symbols | `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`, `#dailyTileDrainageMm`, `#effectiveDrainageCoefficientMmPerDay`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain`, `#setOutletBlocked`, `#installTile`, `#repairTileBlowout`, `#applyTileBlowout`, `#tileBlowoutProbability`, `#stormTileBlowoutProbability`, `#tileInstallationCostCents`, `#tileBlowoutRepairCostCents`; `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `#setDrainageBlocked`, `#controlledDrainageRetention`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `src/farmbench/engine/soil.ts#updateSoilWithFlux`. |
| Evidence class | source-verified. |

## Why they compound rather than cancel (source-verified)

- Irrigation is capped at field capacity in `applyIrrigateCompletion` (`targetWater = min(fieldCapacity, waterMm + effectiveMm)`); excess is recorded as `wastedWaterMm`, so irrigation cannot itself push the field above capacity.
- Drainage removes water only above `fieldCapacity x (1 - retention)` and only at the effective coefficient. A blocked outlet cuts that coefficient to 25% (blown to 15%), so a wet field stays wet longer; `drainedWaterloggingFactor` then lowers the yield condition, and the next irrigation meets `SOIL_SATURATED` and is refused rather than silently over-applied.
- Controlled outlets intentionally hold water (`controlledDrainageRetention` 0.35 rising to 0.6 over 30 days), which is a management choice that can worsen saturation in a wet spell - a real trade-off, not a no-op.

## Findings

- **DW-16 (Low)** - `setDrainageBlocked` reports a block without writing it. See [findings-and-fixes.md](findings-and-fixes.md#dw-16).
