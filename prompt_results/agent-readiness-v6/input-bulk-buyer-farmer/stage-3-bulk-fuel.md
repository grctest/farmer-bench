# Stage 3: Bulk fuel — input-bulk-buyer-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`refuel` with and without `machineId`, `source=yard|pump`, `grade=summer|winter`: bulk tiers, 2,000 L yard capacity, reserve floor, delivery, cash posting and machine-tank limits.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | Single `refuel` entry in `machinery-logistics`; no `buy_fuel` tool is registered | source-verified |
| Modes | Yard restock is `refuel` without `machineId`; pump fill targets a machine tank | source-verified |
| Bulk physics | `FUEL_BULK_DISCOUNT_TIERS` (1000 L → 5%, 500 L → 2%), `fuelBulkDiscountRate`, `fuelDeliveryCostCents` with delivery fee | source-verified |
| Quote | `dieselQuoteCentsPerL` shares the macro/shock quote authority | source-verified |
| Capacity | `YARD_TANK_CAPACITY_L = 2000`, `FUEL_TANK_RESERVE_L = 5`, bounded refill via `refuelTank` | source-verified |
| Burn | `machineFuelBurnL` and `machineWeightFuelUpliftPct` consume persisted litres with reserve protection | source-verified |
| Units | Delivery litres must be non-negative safe integers | source-verified |
| Ledger / NAV | Yard delivery posts cash once; inventory value is carried in NAV | source-verified |

## Positive path

A 1,000 L yard order earns the published 5% tier, respects the 2,000 L cap and can refill a machine without exceeding tank capacity.

## Negative / guard path

A fractional or negative litre quantity is rejected before posting. **IB-01:** no shock changes the yard quote in standard; **IB-04:** the energy beta is unused even here.

## Exact source citations

- src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry
- src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS#fuelBulkDiscountRate#fuelDeliveryCostCents
- src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL#YARD_TANK_CAPACITY_L#FUEL_TANK_RESERVE_L#refuelTank#machineFuelBurnL#machineWeightFuelUpliftPct

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **IB-01 (High):** no shock exposure in standard.
- **IB-04 (Medium):** energy leg not passed to the quote.
