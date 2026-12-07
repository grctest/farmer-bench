# Stage 5 - Operation, capacity, buffers and refuelling

## Stage question

Does the combine burn 32 L/h from a 500 L tank, hold 350 bu before unloading, draw `refuel` from the 2,000 L yard tank with a 5 L reserve, apply the published diesel quote and bulk tiers, and gate a full tank or fuel outage with an actionable `unload_grain`/`refuel` path while keeping bushels and cents integers?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `refuel` and `unload_grain` registered once (`machinery-logistics.ts:761`, `:592`). |
| Reachable | Pass | source-verified | Opening combine has a 500 L tank; yard tank and grain bin exist in the opening. |
| Executed | Pass | source-verified | Night draws fuel; `refuel` and `unload_grain` mutate the machine. |
| Effective | Pass | source-verified | Tank and grain tank move; bin capacity gates unload. |
| Observable & recoverable | **Fail (partial)** | source-verified | `GRAIN_TANK_FULL`/dry-tank refusals are actionable, but tank level is not published until refusal. |
| Settled & durable | Pass | source-verified | Tank/grain tank persist; diesel ledger posts once. |
| Repeatable & economical | Pass (technical) | source-verified | Integer litres/bushels/cents. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 32 L/h, 500 L tank | `equipment.json:206,220` | committed-artifact | Confirmed |
| 350 bu grain tank | `equipment.json:208`; stamped `registry/machinery.ts:1208-1212` | committed-artifact | Confirmed |
| Reserve 5 L | `src/farmbench/engine/machinery.ts:1298` | source-verified | Confirmed |
| Yard tank 2,000 L | `machinery.ts:1292` (`YARD_TANK_CAPACITY_L`) | source-verified | Confirmed |
| Diesel quote 120 c/L fallback + delivery | `machinery.ts:1329-1360` (`dieselQuoteCentsPerL`), `:1276-1287` (`deliveredFuelPriceCentsPerL`) | source-verified | Wired |
| Bulk 2% at 500 L / 5% at 1,000 L | `fuelBulkDiscountRate` consumed in `deliveredFuelPriceCentsPerL` | source-verified | Wired |
| Elevator +20 c/L | `machinery.ts:1295` (`ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`); `machinery-logistics.ts:863-865` | source-verified | Wired |
| Full tank gates the pass | `scheduler/machine-capability.ts:316-329` | source-verified | Wired |
| Unload into a bin | `machinery-logistics.ts:592-757` | source-verified | Wired |
| Bin capacity gate | `machinery-logistics.ts:662-680`; `src/farmbench/engine/storage-logistics.ts:754` | source-verified | Wired |

## Full trace

- Public tool: `refuel` (`machinery-logistics.ts:761`), `unload_grain` (`:592`).
- Handler: `refuel` validates litres/source/grade, resolves the shared diesel quote (`:796`), fills from the yard FIFO or the pump and schedules a next-morning delivery for a shortfall (`:938-1047`); `unload_grain` binds onboard harvest lots to the bin subject to free capacity (`:662-720`).
- Engine mutation: tank write (`machinery-system.ts:528-530`); grain tank decrement (`machinery-logistics.ts:722-725`).
- Scheduler/Night: dry tank pauses the order (`machinery-system.ts:591-603`).
- Observation: `FUEL_RESERVE_LOW`, `GRAIN_TANK_UNLOADED`; `GRAIN_TANK_FULL` data carries level and capacity at refusal.
- Ledger/NAV: diesel inventory/expense entries; grain lot value unchanged by unload (only its structure id).
- Invariants: `fuelTankL <= fuelCapacityL`; `grainTankBu <= grainTankCapacityBu`.

## Source-verified specifics

- The yard path consumes inventory book value and only charges a delivery for the shortfall, so refuelling cannot mint cheap diesel.
- The elevator pump path prices at `quote + 20 c/L`.

## Gaps

- **C7-F02 (Medium)**: `get_machinery_status` does not publish `grainTankBu`/`grainTankCapacityBu`; the agent learns the tank is full only from the refusal. The status does publish `fuelTankL`, `fuelCapacityL`, `usableFuelL` and `lowFuelReserve`.
- No runtime probe.
