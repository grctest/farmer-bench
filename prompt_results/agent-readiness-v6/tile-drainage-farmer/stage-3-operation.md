# Stage 3: Operation — tile-drainage-farmer

## Stage verdict

Fully functional (source-verified).

## Scope

`manage_water_ops action=outlet|block|unblock` and the live agronomy soil-water path: controlled-drainage retention, actual drainage, trafficability and Night effects.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `manage_water_ops` entry with exact outlet modes and `manage_water` action metadata | source-verified |
| Reachable | Requires a drainage seam | source-verified |
| Executed | `setDrainageOutlet`/`setDrainageBlocked` mutate field drainage | source-verified |
| Effective | `tileDrainageForSoil`/`controlledDrainageRetention` alter soil water and `isTrafficable`/`assessWorkWindow` | source-verified |
| Observable | Outlet state in status/observation | source-verified |
| Settled | `drainageNightEffects` has a live Night caller in `automation.ts` | source-verified |
| Repeatable | Settings persist across ticks | source-verified |

## Positive path

Setting a controlled outlet retains water; unblocking drains soil and improves trafficability and work windows.

## Negative / guard path

Invalid outlet modes are refused; no drainage record stays neutral.

## Exact source citations

- src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries
- src/farmbench/engine/water-operations.ts#setDrainageOutlet#setDrainageBlocked#controlledDrainageRetention
- src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil; src/farmbench/engine/soil.ts#isTrafficable; src/farmbench/engine/work-windows.ts#assessWorkWindow
- src/farmbench/engine/automation.ts#runNightAutomations (line 212)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
