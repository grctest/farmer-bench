# Stage 3: Operation — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`manage_water_ops action=outlet|block|unblock` and the live agronomy soil-water path: controlled-drainage retention, actual drainage, trafficability and Night effects.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | Single `manage_water_ops` entry, action metadata `manage_water`, phase `M/A/E` | source-verified |
| Aliases | `action`/`verb`, `fieldId`/`field_id` | source-verified |
| Mutation | `setDrainageOutlet`, `setDrainageBlocked` persist outlet state | source-verified |
| Physics | `effectiveDrainageCoefficientMmPerDay`, `tileDrainageForSoilWater`, `controlledDrainageRetention`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain` | source-verified |
| Per-tick path | `settleFieldWeatherAndSoil` consumes drainage in the agronomy tick | source-verified |
| Trafficability | `isTrafficable` and `assessWorkWindow` gate field work on the settled soil state | source-verified |
| Night effects | `drainageNightEffects` called from `advanceDrainageNight` in Night automation, including maintenance and decay | source-verified |
| Invariants | `assertSensingMarketingWaterState` and `assertDrainageState` bound water/drainage state | source-verified |

## Positive path

Setting a controlled outlet changes effective drainage and soil water on the next tick, reopening trafficable work windows sooner.

## Negative / guard path

A blocked outlet lowers effective drainage; an untiled field is neutral. Prior TD-03 (dead Night helpers) is **closed** — `drainageNightEffects` delegates to maintenance, runoff and decay helpers and has a live caller.

## Exact source citations

- src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries
- src/farmbench/engine/water-operations.ts#setDrainageOutlet#setDrainageBlocked#controlledDrainageRetention
- src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay#tileDrainageForSoilWater#drainageNightEffects
- src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil
- src/farmbench/engine/automation.ts#advanceDrainageNight
- src/farmbench/engine/work-windows.ts#assessWorkWindow

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
