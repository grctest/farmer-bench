# Stage 2 — Quote and delivery

## Question

Does `fuelDeliveryCostCents` price a `refuel` order, post the same cost to the ledger, and land the fuel on the right day and in the right tank?

## Intended contract (docs)

`lat.md/machinery-labor.md#Fuel and logistics` (line 17) names `fuelDeliveryCostCents` and `FUEL_BULK_DISCOUNT_TIERS`, and says `refuelTank` fills the `YARD_TANK_CAPACITY_L` yard tank. `lat.md/machinery-labor.md#Inputs and upkeep` frames fuel as a priced input subject to supplier shocks and bulk purchasing.

## What works

- `fuelDeliveryCostCents` has live production callers: `src/farmbench/tools/registry/machinery-logistics.ts:315,476,558` and `src/farmbench/tools/registry/machinery.ts:1458` (generator refuel). The pricing helper is `src/farmbench/engine/machinery.ts#fuelDeliveryCostCents:572-580`: `litres × (120 + 15)` cents minus the bulk tier (`src/farmbench/engine/machinery.ts#FUEL_BULK_DISCOUNT_TIERS:554-558`).
- Quote/helpers in the seed-1 probe: 100 L → 13,500¢ / 0%; 500 L → 66,150¢ / 2%; 1000 L → 128,250¢ / 5%. The yard-order call `refuel {machineId:'', litres:1000}` returned `costCents: 128250`, `discountRate: 0.05`, `discountCents: 6750` — an exact match to the helper.
- The quote is the posted price: `POST-000002 "Order fuel delivery FUEL-YARD-0"` debits `prepaid_expenses` 128,250¢ and credits `cash` 128,250¢; cash fell by exactly 128,250¢; `state.scheduled` gained `FUEL-YARD-0`, `kind: 'fuel_delivery'`, `dueDay: 2`, `quantity: 1000`, `unit: 'L'`, `inventoryLotId: 'FUEL-LOT-0-YARD'`.
- Delivery lands on the right day and inventory, next morning: after one `advance_one_day` (clock day 1 → day 2, ticks 0 → 4), `FUEL-LOT-0-YARD` appeared as a diesel lot with 1000 L / 128,250¢, `scheduledRemaining: 0`, notice `FUEL_DELIVERED`, and `POST-000007 "Receive fuel delivery …"` debited `inventory` and credited `prepaid_expenses` 128,250¢. The live path is `src/farmbench/engine/machinery-system.ts#deliverDueFuel:409-485`, called at line 81 of the machinery tick.
- Machine fill physically clamps to capacity (`fill = Math.min(litres, space)` at `src/farmbench/tools/registry/machinery-logistics.ts:233`): a `refuel {litres:200}` request on `utility_tractor_75` filled only 70 L and set `fuelTankL: 70` — matching catalog tank sizing via `src/farmbench/engine/machinery-system.ts#fuelCapacityFor:312-325`.
- The delivered fuel is consumed FIFO from inventory and posted at book value: `POST-000010 "Refuel utility_tractor_75 (yard)"` debits `fuel_expense` 8,400¢ and credits `inventory` 8,400¢ (70 L × the opening 120¢/L lot).

## What is broken or missing for an AI agent

- **The refuel result's `costCents` is misleading for yard draws.** The same call that posts `fuel_expense` 8,400¢ returns `costCents: 0` and `cashDelta: 0` (`src/farmbench/tools/registry/machinery-logistics.ts:381-391`, where `costCents = delivery?.costCents ?? 0`). An agent cannot reconcile the response with the ledger without reading it directly.
- **Two different prices for the same litres.** A bulk yard order is priced at 128.25¢/L (delivered, after 5% discount), but the subsequent machine fill consumes the older 120¢/L lot first (`consumeDiesel`, machinery-logistics.ts:585-618). There is no single "what did this litre cost" figure for the agent; `fuelDeliveryCostCents` is not the price used at burn/settlement.
- **`refuelTank` is not the implementation of the fill.** The published helper `src/farmbench/engine/machinery.ts#refuelTank:149-156` has no production caller (only public re-exports and tests). The clamp and write are duplicated inline at `src/farmbench/tools/registry/machinery-logistics.ts:233,268,339`, so a future change to the helper would not change the tool.
- **Yard capacity is enforced, but incoming stock is not shown in the observation** (stage 1): an agent can hit `TANK_CAPACITY` at line 304 without having seen `onHandL`/`incomingL` in `buildObservation`.

## Fix

1. Make the refuel result report the actual posted cost and its basis: return both the delivery quote (`costCents` when `shortfall > 0`) and the `fuel_expense` posting for `fromYard`, e.g. `{ deliveredCostCents, consumedBookCents, ledgerPostingId }` at `src/farmbench/tools/registry/machinery-logistics.ts:378-392`.
2. Route the clamp through `refuelTank(tankBefore, fill, capacity)` at machinery-logistics.ts:233/268/339 and delete the inline duplicate, so quote/fill/settlement share one primitive.
3. Publish yard on-hand, incoming litres and due days in the `fuel` observation view (stage 1 fix), including `TANK_CAPACITY` preconditions.

## Evidence citations

`src/farmbench/engine/machinery.ts#fuelDeliveryCostCents:572-580`, `#FUEL_BULK_DISCOUNT_TIERS:554-558`, `#refuelTank:149-156`; `src/farmbench/tools/registry/machinery-logistics.ts#machineryLogisticsToolEntries:177-395`, `#scheduleFuelDelivery:453-533`, `#orderYardFuel:535-583`, `#consumeDiesel:585-618`; `src/farmbench/engine/machinery-system.ts#deliverDueFuel:409-485`; probes `fuel-probe.out2.json` field `stage2` (quoteHelpers, order1000, scheduled, ledgerAfterOrder, delivery, machineFill).
