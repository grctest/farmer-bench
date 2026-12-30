# Stage 8 — Drainage and water interaction

**Verdict: Functional at source level (runtime not re-probed).** Tile installation, drainage-driven soil-water removal, waterlogging relief, trafficability gain, blowout and repair are live, persisted and observable.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Default tile system 15 m / 1.1 m / 12 mm/day / 95,000¢/ac | `tile-drainage.ts#DEFAULT_TILE_SYSTEM:96-101` | source-verified |
| Installation | `tile-drainage.ts#installTile:228`; tool `install_tile` (`field-work.ts:1422-1630`) with ledger posting, cash check and frozen-ground guard | source-verified |
| Soil-water drainage | `tile-drainage.ts#tileDrainageForSoilWater:311`; applied at `agronomy-field-weather.ts:306` → `updateSoilWithFlux` | source-verified |
| Waterlogging factor (WFPS 0.55–0.8) | `tile-drainage.ts#drainedWaterloggingFactor:375-430`; agronomy `:1858` | source-verified |
| Trafficability gain (cap 0.25) | `tile-drainage.ts#drainageTrafficabilityGain:450`; invariant cap at `invariants-extra.ts:2603-2607` | source-verified |
| Blowout probability & 8% repair | `tile-drainage.ts#tileBlowoutProbability:556`, `#stormTileBlowoutProbability:626`, `#applyTileBlowout:687`, `#tileBlowoutRepairCostCents:674` (8% install), `#repairTileBlowout:737` | source-verified |
| Blowout roll live | `agronomy-field-weather.ts:103,199-205` (once per crop year via `tileBlowoutCooldownActive`) | source-verified |
| Night drainage sweep | `tile-drainage.ts#drainageNightEffects:905-945`; `automation.ts:334-380` (`advanceDrainageNight`), `runNightAutomations:565`; called at `scheduler/index.ts:2326` | source-verified |
| Visibility and repair | `get_field_status.drainage` (`observability.ts:670`), `get_drainage_status` (`infrastructure.ts:1035`), `repair_tile` (`infrastructure.ts:1149`) | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `install_tile` (field_work, M/A/E), `get_drainage_status` (operations, `*`), `repair_tile` (operations, M/A/E) |
| Handler | `field-work.ts` / `infrastructure.ts`; ledger debit `structures` vs `cash` for install |
| Engine | `installTile`, `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout`, `drainageNightEffects` |
| Scheduler/Night | `scheduler/index.ts:2326` → `runNightAutomations` → `advanceDrainageNight` |
| Persisted state | `field.drainage` (tile, condition, outlet, blowout, `lastBlowoutYearIndex`, trafficabilityGain), `field.soil.waterMm` |
| Invariants | `assertDrainageState` (`invariants-extra.ts`), gain ≤ 0.25 |
| Observation | `get_field_status.drainage`, tile condition/effective drainage, blowout flag; `get_drainage_status` |
| Ledger/NAV | install/repair cash postings; drainage affects yield not land NAV directly |
| Findings | none specific; shared FH-05 visibility note |

## Notes

- `drainageNightEffects.drainedMm` is advisory (the agronomy tick applies `tileDrainageForSoilWater` to the soil-water pool); the Night sweep persists condition decay, upkeep and trafficability gain.
- `tileBlowoutProbability` is reached through `stormTileBlowoutProbability`, so it is live.
