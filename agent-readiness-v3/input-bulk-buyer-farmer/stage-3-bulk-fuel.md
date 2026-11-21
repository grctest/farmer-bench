# Stage 3 - Bulk fuel

Intended behavior: bulk diesel deliveries earn discount tiers, respect yard-tank capacity and a reserve floor, charge delivery, and settle into inventory; operating machines burn that fuel with a weight-driven uplift. `lat.md/machinery-labor.md#Machinery, labor, and stores#Fuel and logistics` cites `fuelBulkDiscountRate`, `FUEL_BULK_DISCOUNT_TIERS`, `fuelDeliveryCostCents`, `defaultFuelCapacityL`, `refuelTank`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `machineFuelBurnL` and `machineWeightFuelUpliftPct`.

## What works now

- `refuelToolEntry` (`src/farmbench/tools/registry/machinery-logistics.ts:173`) is exposed with no machine id as a yard-tank restock. Seed-1 probes confirmed: 600 L -> `discountRate 0.02`, cost 79,380c (2% tier); 1,000 L -> `discountRate 0.05`, cost 128,250c (5% tier). Tiers come from `FUEL_BULK_DISCOUNT_TIERS` (`src/farmbench/engine/machinery.ts:555`) via `fuelBulkDiscountRate` (`:562`) and `fuelDeliveryCostCents` (`:573`).
- Capacity is enforced: `orderYardFuel` (`:530`) and the yard branch of `refuel` (`:299-313`) reject orders where `onHand + incoming + litres > YARD_TANK_CAPACITY_L` (2,000 L, `machinery.ts:585`) with `TANK_CAPACITY`. Seed-1 probe: with 1,000 L on hand and 600 L incoming, a 1,000 L order was rejected.
- Delivery is real: `scheduleFuelDelivery` (`:454`) posts prepaid_expenses/cash and creates a `fuel_delivery` scheduled item; `deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:407`) settles it into a diesel inventory lot on the next morning.
- Machine burn is real and weight-sensitive: `machineWeightFuelUpliftPct` (`machinery.ts:533`) is consumed by `regimeFuelUplift` (`machinery-system.ts:336`) and folded into `machineFuelBurnL` (`:104-108`), drawing down `fuelTankL` (`:158-168`). Pump refuel and yard draw also post `fuel_expense` (`machinery-logistics.ts:252`, `:353`).

## What is broken or missing now

F-05 (MEDIUM): `FUEL_TANK_RESERVE_L = 5` (`src/farmbench/engine/machinery.ts:595`) has no production caller outside its own file (grep across `src/` finds only the definition). Neither `refuelToolEntry`, `deliverDueFuel`, nor the burn path (`machinery-system.ts:158-168`) enforces a floor: a machine runs until `tankBefore < burnL`, at which point it is simply marked dry (`fuelTankL = 0`). The documented "safety floor" does not exist in behavior; the persona's "keep reserves above the floor" has no mechanical target.

F-04 (HIGH, stage 2): the bulk tiers price off a fixed 120c/L+15c/L, so the discount is a flat volume rebate with no timing dimension, and it cannot respond to macro signals or shocks.

F-06 (LOW): `orderYardFuel` checks `state.finance.cashCents < litres * (120+15)` at `src/farmbench/tools/registry/machinery-logistics.ts:552-553`, but `scheduleFuelDelivery` charges the discounted `fuelDeliveryCostCents(litres)` at `:476`. The affordability gate is stricter than the actual debit, so a near-cash-constrained buyer can be rejected for an order it could afford.

## Exact fixes

1. Consume `FUEL_TANK_RESERVE_L` in `refuelToolEntry`: compute `availableForBurn = tankBefore - FUEL_TANK_RESERVE_L` and cap burn so the floor is preserved; expose a `reserveFloorL` field and a `RESERVE_LOW` warning when a tank approaches it. Add a matching check in `machinery-system.ts:158-168`.
2. Route bulk-fuel pricing through the shared macro/shock quote helper from stage 2 (F-04).
3. Make the `orderYardFuel` funds check use `fuelDeliveryCostCents(litres)` (the actual charge) instead of the undiscounted gross.
