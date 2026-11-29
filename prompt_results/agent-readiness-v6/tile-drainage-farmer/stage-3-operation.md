# Stage 3: Operation — tile-drainage-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `manage_water_ops action=outlet|block|unblock` with `manage_water` metadata | source-verified |
| Reachable | Phase locks, exact outlet modes, required alternatives | source-verified |
| Executed | Handlers call `setDrainageOutlet`/`setDrainageBlocked` | source-verified |
| Effective | Settings change soil water and schedulable work via live agronomy path | source-verified |
| Observable | Outlet state published | source-verified |
| Settled | Night effects live via `drainageNightEffects` | source-verified |
| Repeatable | Settings persist across ticks | source-verified |

## Trace (source-verified)

Outlet/block/unblock settings feed `effectiveDrainageCoefficientMmPerDay`, `settleFieldWeatherAndSoil` soil water, `isTrafficable` and `assessWorkWindow`; they are not stored-only settings. `drainageNightEffects` has a live Night caller (TD-03 closed).

## Positive path

A controlled-drainage setting changes soil water and opens work windows.

## Negative / guard path

A blocked outlet throttles drainage and cannot claim a trafficability gain.

## Exact source symbols

- `engine/water-operations.ts#setDrainageOutlet#setDrainageBlocked#controlledDrainageRetention`
- `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay#drainageTrafficabilityGain`
- `engine/automation.ts#runNightAutomations`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
