# Stage 05 — Operation, capacity, buffers and refuelling

## Stage question

Does the tractor burn 14 L/h from a 250 L tank, refuel from the 2,000 L yard tank with the 5 L pickup reserve and the published price tiers, and gate a dry tank with an actionable path?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `refuel` registered once |
| Reachable | Pass | source-verified | Yard or pump |
| Executed | Pass | source-verified | Tank, grade, yard stock, ledger mutate |
| Effective | Pass | source-verified | State-derived quote; no caller price |
| Observable & recoverable | Pass | source-verified | `FUEL_RESERVE_LOW`, `FUEL_EMPTY` |
| Settled & durable | Pass | source-verified | One ledger post |
| Repeatable & economical | Pass | source-verified | Integer litres/cents |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 250 L / 14 L/h | `src/farmbench/catalog/data/equipment.json:50,55` | source-verified | Confirmed |
| Refuel handler | `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (`:764-...`) | source-verified | Yard/pump, grade |
| Diesel quote | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (`:1329-1360`) | source-verified | 120¢ fallback + shocks + macro |
| Delivery/bulk | `src/farmbench/engine/fuel-pricing.ts:15-55` | source-verified | +15¢/L; 2%≥500 L, 5%≥1,000 L |
| Elevator premium | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (`:1295`) | source-verified | +20¢/L |
| Yard capacity | `machinery.ts#YARD_TANK_CAPACITY_L` (`:1292`) | source-verified | 2,000 L |
| 5 L reserve | `machinery.ts#FUEL_TANK_RESERVE_L` (`:1298`) | source-verified | Machine pickup floor |
| Dry pause | `machinery-system.ts:514-520, 591-600`; `scheduler/machine-capability.ts:285-299` | source-verified | `FUEL_EMPTY` |
| Speed authority | `machinery.ts#travelSpeedKphFor` (`:790-801`) | source-verified | 30 kph |

## Full trace

- Tool: `refuel`.
- Handler: quote → capacity → pump/yard → ledger → tank.
- Engine: Night fuel draw and terrain uplift.
- Scheduler: activation `FUEL_EMPTY`; mid-pass dry pause.
- Observation: `fuelTankL`, `usableFuelL`, `lowFuelReserve`.
- Ledger / NAV: fuel expense or yard inventory.
- Invariants: tank bounded.

## Source-verified specifics and gaps

- 250 L at 14 L/h gives ~17.5 usable hours per tank.
- No caller-controlled price; `litres` must be a positive safe integer.
- No runtime probe.
