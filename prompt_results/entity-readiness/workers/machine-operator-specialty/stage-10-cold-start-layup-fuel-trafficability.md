# Stage 10 - Cold start, winter lay-up, fuel reserve and trafficability

Stage verdict: **Fully functional** technically.

Each condition is a real gate or cost with a public recovery path.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Cold start | `COLD_START_REFUSED` when summer diesel cannot start a cold machine (machine-capability.ts:270-292; `coldStartFailureRisk`, machinery.ts). Recovery `refuel` with winter diesel. `COLD_WEAR_MULTIPLIER` raises wear in freezing weather (machinery-system.ts:450-460). |
| Winter lay-up | `MACHINE_LAID_UP` refusal (machine-capability.ts:172-190); `lay_up_machine`/`unlay_machine` tools; `machineLaidUpForYear` state. |
| Fuel reserve | `FUEL_TANK_RESERVE_L = 5` (machinery.ts:1461); `FUEL_EMPTY` refusal at/below reserve (machine-capability.ts:293-320); [[src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve]] never draws below the floor and marks `dry` (1555-1580); the machinery system pauses on a dry tank (machinery-system.ts:420-430). Recovery `refuel`. |
| Trafficability | Field trafficability and infrastructure gates pause the order with a reason (scheduler/index.ts:959-990); a `trafficOverride` on a work order prices the extra mud wear/fuel (scheduler.md). |

## Findings

None.
