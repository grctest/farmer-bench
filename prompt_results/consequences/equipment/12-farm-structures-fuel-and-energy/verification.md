# Verification

## Run identity

Seed 1 (repeats 2, 3); ruleset `standard`; standard diversified farm;
observability `full`; livestock detail `herd`; perturbation `baseline`;
difficulty `standard`; stance `pragmatist`; 365 days (730 for year-boundary
claims). **Runtime not re-probed.**

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| Opening structures exist | pass | `scenario.ts#STRUCTURES` |
| Storm/flood damage bounded and event-stamped | pass | `infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyFloodAssetExposure` |
| Structure storm history accumulates | pass | `accumulatedStormDamagePct` at `:1358,1405,1848` |
| Machine storm history accumulates | **fail** | F5, `:1515` |
| Barn capacity loss counts only barns | pass | `:1174-1180` |
| Bin failure spoils stored grain | pass | `failedStorageSpoilageFactor`; `market-system.ts` |
| Fuel leak posts once and draws reserve | pass | `machinery-system.ts`; `fuel-pricing.ts#fuelTankLeakSettlement` |
| Fuel grade gates every outlet | pass | `fuelLotExitGate` |
| Outage bounded and generator priced | pass | `power-system.ts#advancePowerNight`, `MAX_OUTAGE_DAYS` |
| Protected yield consumes structure condition | **fail** | F1 |
| Protected energy is always settled or recorded | **fail** | F2 |
| Protected-structure cap is a coded refusal | **fail** | F3 |
| Occupied protected structure cannot be sold silently | **fail** | F4 |
| Storm/repair postings once-only | pass | event stamps, once keys |

## Authorized probes

None.

## Replay and year-boundary assertions

Source persistence and event-stamp idempotency are asserted. Not executed: a
730-day structure cycle, a bin-failure spoilage replay, an outage/lay-up year
boundary, or a fuel-leak replay. Recommended before ranking.

## Non-re-probed statements

All runtime behavior is **not re-probed**. No tests, lint, typecheck,
`lat check`, full checks or providers were run.

## Queries used

`STRUCTURES|water_system|fuel_tank|grain_bin_hopper`,
`applyStructureWeatherDamage|applyFloodAssetExposure|protectAssetsFromFlood|accumulatedStormDamagePct`,
`barnCapacityLossHead|failedStorageSpoilageFactor|structureInUse|clearProtectedStructureSeams`,
`fuelTankLeakLitres|applyFuelTankLeakReserve|fuelTankLeakSettlement|fuelLotExitGate`,
`powerAvailable|advancePowerNight|generatorUsable|lowGeneratorReserveAlert|POWER_LOAD_SHEDDING_MODE`,
`protectedYieldFactor|frostBufferC|advanceProtectedNight|MAX_PROTECTED_STRUCTURES`,
`GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS`.
