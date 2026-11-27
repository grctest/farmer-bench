# Stage 3 — Blowout

Question: does a blowout actually reduce drainage capacity and mutate state?

## Design intent

`lat.md/land-water.md#Drainage` says `applyTileBlowout` prices failure and erosion; `lat.md/weather.md#Per-field weather and soil settlement` describes the roll and notice.

## What works (source-verified)

- `src/farmbench/engine/tile-drainage.ts#applyTileBlowout(field)` (`:555-571`) validates the drainage record, computes `repairCostCents = field.acres * installCostCentsPerAcre * 0.08` (`:545-552`), sets `tileBlowout: true`, clears `outletBlocked`, multiplies `tileCondition` by 0.6 and `waterwayCondition` by 0.7. This is a genuine field-state mutation.
- `effectiveDrainageCoefficientMmPerDay` (`:178-195`) multiplies design coefficient by condition × `blowout ? 0.15 : 1` × `outletBlocked ? 0.25 : 1` × outlet control × `assetServiceFactor`; `dailyTileDrainageMm` (`:199-208`) caps soil-water drainage by it, so a blowout reduces real soil-water flux, WFPS and trafficability reopening.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:153-196` applies the blowout, emits a single `TILE_BLOWOUT` notice and queues a `repair_tile` work order via `planOperation`/`createWorkOrder` with `effectData.repairCostCents`.
- Drainage results feed erosion/trafficability through `tileReopensField` (`tile-drainage.ts:373`) and the soil-water flux (`agronomy-field-weather.ts:273-292`), so capacity loss is consequential.

## What is broken / missing for an AI agent

- `applyTileBlowout` always clears `outletBlocked` (`:565`), silently discarding a controlled-drainage setting the agent may have paid to establish (`manage_water_ops` block/unblock). No notice mentions the lost setting.
- `repairTileBlowout` restores `tileCondition` to at least 0.9 (`:580`) but never restores `waterwayCondition` reduced by the blowout (`:567`), so sediment exposure stays degraded after a "successful" repair.

## How to fix

- Preserve `outletBlocked`/`outletControl` through blowout, or emit a `DRAINAGE_SETTING_LOST` notice with `manage_water_ops` as enabling tool.
- Restore `waterwayCondition` (or at least half the loss) in `repairTileBlowout`.
