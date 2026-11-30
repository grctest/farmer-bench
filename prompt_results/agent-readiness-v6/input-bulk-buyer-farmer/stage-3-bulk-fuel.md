# Stage 3: Bulk fuel — input-bulk-buyer-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Single `refuel` entry; no `buy_fuel` | source-verified |
| Reachable | `source=yard|pump`, `grade`, `machineId` optional, cash | source-verified |
| Executed | `refuelTank` + yard delivery handlers | source-verified |
| Effective | Bulk tiers, 2,000 L capacity, reserve floor, real burn | source-verified |
| Observable | Tank/reserve reads | source-verified |
| Settled | Delivery + cash posted | source-verified |
| Repeatable | Litres safe integers; capacity bounds | source-verified |

## Trace (source-verified)

`refuel` without `machineId` restocks the 2,000 L yard tank with bulk tiers and next-morning delivery; with `machineId` it fills a machine tank bounded by `defaultFuelCapacityL` and reserve. `machineFuelBurnL`/`machineWeightFuelUpliftPct` make burn real. Note: yard/supplier `fuel_terminal` has no `bulk_discounts` (IB-03) but `fuelBulkDiscountRate` still applies published tiers.

## Positive path

A bulk yard restock earns the published tier and burns down over work.

## Negative / guard path

A tank over capacity or below cash is refused without charge.

## Exact source symbols

- `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS#fuelBulkDiscountRate#fuelDeliveryCostCents`
- `engine/machinery.ts#YARD_TANK_CAPACITY_L#FUEL_TANK_RESERVE_L#refuelTank#machineFuelBurnL`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) IB-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`. Historical stage analysis above is retained; no runtime probe was run.
