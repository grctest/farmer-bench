# Stage 7: Blowout, blowout repair and waterway

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Mechanic | Behaviour | file:line | Evidence |
|---|---|---|---|
| Base blowout probability | `tileBlowoutProbability`: rain, slope, condition, age, blocked outlet, controlled retention; capped 0.9 | `src/farmbench/engine/tile-drainage.ts:465-515` | source-verified |
| Storm probability | `stormTileBlowoutProbability` multiplies by up to 2.4 on heavy rain/wind; capped 0.95 | `tile-drainage.ts:517-557` | source-verified |
| Seeded roll | `uniform(seed,'weather', absoluteDay, 'tile-blowout:<field>')` | `src/farmbench/engine/agronomy-field-weather.ts:182-197` | source-verified |
| Blowout effect | `applyTileBlowout`: `tileBlowout=true`, condition x0.6, waterway x0.7, outlet cleared | `tile-drainage.ts:572-589` | source-verified |
| Queue | `repair_tile` construct work order with `repairCostCents` | `agronomy-field-weather.ts:203-246` | source-verified |
| Repair cost | `tileBlowoutRepairCostCents` = acres x install rate x 0.08 | `tile-drainage.ts:559-570` | source-verified |
| Repair restore | `repairTileBlowout`: clears blowout/outlet, condition >= 0.9 | `tile-drainage.ts:591-600` | source-verified |
| Repair outlets | direct `repair_tile` (`src/farmbench/tools/registry/infrastructure.ts:1002-1089`) and completed construct order (`src/farmbench/engine/crop-interventions.ts:190-221`) | - | source-verified |
| Waterway conveyance | `waterwayConveyanceShare` = waterwayFraction x 8 x condition, capped 1 | `tile-drainage.ts:361-366` | source-verified |
| Waterway sediment | `waterwaySedimentLossKgHa` capped 5,000 kg/ha; routed via `waterwaySedimentLossForField` | `tile-drainage.ts:618-659`; callers `agronomy.ts:1490`, `tools/registry/observability.ts:2479` | source-verified |

Both failure and recovery are observable: a `TILE_BLOWOUT` notice is emitted,
`get_drainage_status` publishes the blowout and the effective coefficient, and
`repair_tile` restores drainage. Stage verdict: **fully functional**.
