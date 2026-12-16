# Stage 3 - Drainage assist (tile, outlet, repair)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `install_tile`, `manage_water_ops {outlet, block, unblock}`, `repair_tile` registered once. |
| Reachable | pass | Requires field, cash and (outlet) a tile system. |
| Executed | pass | `src/farmbench/engine/tile-drainage.ts#installTile` adds a system; `#dailyTileDrainageMm` and `#tileDrainageForSoilWater` drain each tick; `#effectiveDrainageCoefficientMmPerDay` applies condition, outlet block and infrastructure derate; `#drainedWaterloggingFactor` improves yield conditions; `#drainageTrafficabilityGain` reopens fields; `#tileReopensField` is the predicate. |
| Effective | pass | `src/farmbench/engine/water-operations.ts#setDrainageOutlet`/`#setDrainageBlocked` persist the setting; `#controlledDrainageRetention` changes actual drainage; storm blowouts are applied by `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` with `NOTICE-TILE-BLOWOUT` (resolved CT-03) and repaired by `#repairTileBlowout`.
| Observable / recoverable | pass | `get_drainage_status` reads condition, effective capacity and blowout odds; repair cost is engine-derived; duplicate repair is refused.
| Settled / durable | pass | Tile state persists; repair posts once.
| Repeatable / economical | pass | Multiple install/repair cycles per season.

## Trace

- Engine: `installTile`, `dailyTileDrainageMm`, `tileDrainageForSoilWater`, `effectiveDrainageCoefficientMmPerDay`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileReopensField`, `stormTileBlowoutProbability`, `applyTileBlowout`, `tileBlowoutRepairCostCents`, `repairTileBlowout`.
- Night caller: `settleFieldWeatherAndSoil`.
- Persisted state: `field.drainage`.
- Observation/alert: drainage status.
- Ledger/NAV: install/repair cost.
- Exact symbols as above.

## Notes

No defect found in this stage (`drainageNightEffects` has a live Night caller per the remediation note).
