# Stage 3: Bulk fuel — input bulk-buyer farmer

## Stage verdict

Fully functional (source-verified).

## Scope

`refuel` with/without `machineId`, `source=yard|pump`, `grade=summer|winter`: bulk tiers, 2,000 L yard capacity, reserve floor, delivery, cash posting, machine-tank limits; no invented `buy_fuel` tool.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `refuelToolEntry`; no `buy_fuel` registration | source-verified |
| Schema | `machineId` optional; yard restock when absent; `source`/`grade` args | source-verified |
| Reachable | Cash and yard capacity | source-verified |
| Executed | `refuelTank` mutates tank/yard; `dieselQuoteCentsPerL` prices | source-verified |
| Effective | `FUEL_BULK_DISCOUNT_TIERS`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, burn uplift | source-verified |
| Observable | Tank/reserve and low-fuel alerts published | source-verified |
| Settled | Cash/ledger posts per litre | source-verified |
| Repeatable | Integer litres; repeat refuels bounded by capacity | source-verified |

## Positive path

A yard restock buys bulk litres at a tier, respects the 2,000 L cap and reserve floor, and debits cash.

## Negative / guard path

Over-cap/under-reserve or insufficient cash refused; no caller-supplied litres float.

## Exact source citations

- src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry
- src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS#fuelBulkDiscountRate#fuelDeliveryCostCents
- src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L#FUEL_TANK_RESERVE_L#refuelTank#machineFuelBurnL#machineWeightFuelUpliftPct

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
