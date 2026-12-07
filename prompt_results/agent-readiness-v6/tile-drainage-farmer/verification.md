# Verification

Fixed setup: seed **42**, current ruleset (`realism_v1` per docs), opening scenario **standard diversified farm**, horizon **365 days**. Runtime: **not re-probed**.

## Verified

- `installTile`, `dailyTileDrainageMm`, `tileDrainageForSoilWater`, `effectiveDrainageCoefficientMmPerDay`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain` and `tileReopensField` exist and are called on live paths (`src/farmbench/engine/tile-drainage.ts`; `src/farmbench/engine/agronomy.ts:1404-1410`).
- `install_tile` is registered at `src/farmbench/tools/registry/field-work.ts:1357-1475`.
- `manage_water_ops` outlet/block/unblock persist their settings (`src/farmbench/tools/registry/water-operations.ts:248-309`).
- `repair_tile` repairs a blowout and completes a bound repair order (`src/farmbench/tools/registry/infrastructure.ts:966-1049`).
- Storm blowout is seeded in `settleFieldWeatherAndSoil` and queues a repair order (`src/farmbench/engine/agronomy-field-weather.ts:163-251`).
- `drainageNightEffects` has a live Night caller at `src/farmbench/engine/automation.ts:305` (`TD-03` resolved).
- Infrastructure failures derate drainage and block field work (`lat.md/land-water.md:39`; `src/farmbench/engine/infrastructure-assets.ts`).
- `computeNav` does not price the `structures` ledger account for tile capital (`src/farmbench/engine/scoring.ts:574-590`, `626-647`).

## Not verified

- No dispatcher call, no 365-day run, no profitability run, no year-boundary run.
- Provider schema parity for `install_tile` design keys was not re-probed; the handler explicitly ignores them.
- Actual workable-day and yield deltas from tile were not measured.

## Search queries used

Scoped to `src/farmbench` and `lat.md` with include filters:

- `installTile|dailyTileDrainageMm|tileDrainageForSoilWater|effectiveDrainageCoefficientMmPerDay|drainedWaterloggingFactor|drainageTrafficabilityGain|tileReopensField`
- `stormTileBlowoutProbability|applyTileBlowout|tileBlowoutRepairCostCents|repairTileBlowout|drainageNightEffects|TILE_DESIGN_BOUNDS`
- `install_tile|repair_tile|tileBlowout`
- `drainage|tile` (scoring)
- `controlledDrainageRetention|setDrainageOutlet|setDrainageBlocked|outletControlFactor`

## Evidence summary

| Claim | Class | Source |
| --- | --- | --- |
| Tile capital not in NAV | source-verified | `src/farmbench/tools/registry/field-work.ts:1435-1446`; `src/farmbench/engine/scoring.ts:574-590`, `626-647` |
| Ponding relief uses design coefficient | source-verified | `src/farmbench/engine/tile-drainage.ts:346-354` |
| Blowout order is unbound `construct` | source-verified | `src/farmbench/engine/agronomy-field-weather.ts:236-249` |
| Direct `repair_tile` works | source-verified | `src/farmbench/tools/registry/infrastructure.ts:978-1049` |
| Install ignores caller design | source-verified | `src/farmbench/tools/registry/field-work.ts:1397-1406` |
| Outlet/block persist | source-verified | `src/farmbench/tools/registry/water-operations.ts:248-309` |

## Finding counts

Critical 0, High 1, Medium 3, Low 0.
