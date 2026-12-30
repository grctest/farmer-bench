# Stage 5 — Operation, capacity, buffers and refuelling

**Verdict for this stage: fully functional (source-verified).**

## Requirement

5 L/h from a 70 L tank; `refuel` draws from the 2000 L yard tank with a 5 L
reserve; `dieselQuoteCentsPerL` quotes the catalog diesel base while
`deliveredFuelPriceCentsPerL` adds 15¢/L delivery and bulk tiers (2% at 500 L,
5% at 1000 L); elevator pump adds 20¢/L; a fuel outage gates the job with an
actionable refuel path; litres and cents are integers with no caller price.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Burn rate 5 L/h | pass | source-verified | `equipment.json` `fuel_l_per_hour`; `machinery-system.ts#FALLBACK_BURN_L_PER_H` loader 5 | catalog wins |
| Tank 70 L | pass | source-verified | `equipment.json` `fuel_capacity_l`; `loaderFuelStamp` | stamped on buy and lease |
| Yard tank 2000 L | pass | source-verified | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L` | capacity check in refuel + yard restock |
| Reserve 5 L | pass | source-verified | `#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` | burn stops at 5 L; `dry` when requested > usable |
| Catalog diesel quote | pass | source-verified | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `products/fuel.json` base 120¢/L | applies supply shock + macro coupling |
| Delivery + bulk tiers | pass | source-verified | `#deliveredFuelPriceCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (1000→5%, 500→2%), `#FUEL_DELIVERY_FEE_CENTS_PER_L` (15) | no stacking; `fuelDeliveryCostCents` for yard orders |
| Elevator pump premium | pass | source-verified | `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (20) | `refuel` `source: 'pump'` |
| Fuel outage gates work | pass | source-verified | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (`FUEL_EMPTY`, `enablingTool: refuel`) | live dry-tank pause in `machinery-system.ts` |
| Integer litres/cents, caller price ignored | pass | source-verified | `refuel` handler | `Number.isSafeInteger(litres)`, `litres > 0`; no price arg; caller `grade` echoed in `ignoredArgs` |
| Yard delivery | pass | source-verified | `refuel` (`machineId` omitted → `orderYardFuel`) | outer-boundary `TANK_CAPACITY` / `INSUFFICIENT_FUNDS` |
| Next-morning delivery | pass | source-verified | `orderYardFuel` / `pendingFuelLitres` | delivery scheduled, status explains shortfall |

## End-to-end trace

- **Tools**: `refuel` (order 73,
  `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`).
- **Schema**: `machineId`, `litres` (positive safe integer), `source`
  (`yard` | `pump`), optional `grade` label (validated then disclosed as
  ignored for yard draws). Unknown source → `VALIDATION_ERROR`; unknown id →
  `UNKNOWN_ID`.
- **Execution**: pump path posts one `fuel_expense`/`cash` entry and updates
  `fuelTankL`, `fuelCapacityL`, `winterDiesel`. Yard path consumes FIFO diesel
  lots (`consumeDiesel`), posts value, and for a shortfall schedules a
  next-morning delivery priced with `fuelDeliveryCostCents` (bulk tier applied).
  The tank is clamped to capacity (`TANK_FULL` if already full).
- **Fuel draw during work**:
  `src/farmbench/engine/machinery-system.ts` computes burn via
  `workOrderFuelBurnL`/`machineFuelBurnL` and applies
  `fuelBurnAgainstReserve`, never consuming the 5 L reserve. A dry result marks
  the order paused with `machine refuel — tank dry`.
- **Observation**: `get_machinery_status` publishes `fuelTankL`,
  `usableFuelL`, `lowFuelReserve`, `fuelReserveL`, `coldStartRiskPct`;
  `observe.ts` publishes `fuelReserveByMachine`; `FUEL_RESERVE_LOW` alert.
- **Ledger**: `fuel_expense` debit / `cash` credit on pump; yard value posting
  from the consumed lot; fuel consumed by work is charged through
  `postWorkOrderCosts` (`fuel` / `inventory` in `#fuelConsumptionPosting`).
- **Invariant**: `assertStateInvariants` bounds fuel tank 0..capacity.

