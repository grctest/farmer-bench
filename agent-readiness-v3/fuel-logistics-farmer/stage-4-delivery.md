# Stage 4 - Delivery

Intended behavior: delivery costs are weighed against stockout and delay risk; an order is prepaid, arrives on a due day, settles into inventory, and is visible to the agent. `lat.md/finance.md#Ledger` requires balanced postings; `lat.md/tool-domains.md#Schema fallbacks` requires tool arguments to be expressible; `lat.md/finance-night.md` covers ordered Night settlement.

## What works now

- `refuel` expresses quantity and source: `litres` (`:185-188`), `source: yard|pump` (`:189-196`), and `grade` (`:197-204`) in `src/farmbench/tools/registry/machinery-logistics.ts`. With no `machineId`, the call routes to `orderYardFuel` (`:205-208`); with a machine id and a yard shortfall, it schedules the missing litres (`:292-377`).
- Prepaid order is real. `scheduleFuelDelivery` (`:454-527`) posts `prepaid_expenses` debit / `cash` credit (`:480-492`), decrements `finance.cashCents` (`:497-500`), and appends a `fuel_delivery` scheduled item with `productId: diesel`, `quantity`, `unit: L`, `inventoryLotId`, and `supplierId: 'fuel-depot'` (`:501-515`).
- Arrival is real and balanced. `deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:407-483`, called at `:79`) filters due `fuel_delivery` items (`:411-417`), posts `inventory` debit / `prepaid_expenses` credit (`:438-455`), mints a diesel inventory lot (`:456-467`), removes the scheduled item (`:468`), and emits a `FUEL_DELIVERED` notice (`:469-479`).
- Seed-1 probe: a 1,000 L bulk order (128,250c) landed next morning as `FUEL-LOT-0-YARD` (1,000 L, value 128,250c) with notice `NOTICE-FUEL-DELIVERED-FUEL-YARD-0`; cash fell by exactly the charged amount; `prepaid_expenses` was debited then credited back.
- Pump source is immediate and priced at a premium: `fill * (120 + 20)` with an `INSUFFICIENT_FUNDS` guard and `fuel_expense`/`cash` posting (`machinery-logistics.ts:233-291`). Probe: 1 L pump refuel cost 140c.

## What is broken or missing now

- **F-01 (CRITICAL): two orders in one round crash settlement.** The prepaid order id is only tick-addressed (`machinery-logistics.ts:478`). Two orders at the same tick share an id; the next phase tick throws in `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:844`) before any delivery can settle. Confirmed by probe. This is the single biggest blocker to "buy several loads on tier breaks" behavior.
- **F-07 (LOW): affordability mismatch.** The funds gate uses undiscounted `litres * (120+15)` (`machinery-logistics.ts:552-553` for yard orders, `:314-315` for yard-draw shortfall) while the scheduled debit is discounted (`:476`); the gate can reject an affordable order.
- **F-08 (LOW): timing is not a real choice.** `nextMorning` (`:419-426`) is the only arrival schedule. There is no way to pay for a later slot, so "delivery where it beats stockout" reduces to "order a day ahead or use the expensive pump".
- **F-03 (HIGH, cross-stage): rationing never touches this path.** `deliverDueFuel` settles the full `order.quantity` with no quantity reduction. `rationedSupplyQuantity` is applied only to `input_delivery` orders (`src/farmbench/engine/supply-shocks.ts:385`), so a fuel order is never cut during a rationing shock. See stage 6.
- Stockout/delay risk is handled physically (a dry tank pauses work) but not priced as a delivery-vs-stockout tradeoff: the tool returns `delivery` cost data but no expected stockout cost, and there is no stockout penalty beyond stalled work.

## Exact fixes

1. (F-01) Generate run-unique delivery ids and assert uniqueness before appending to `state.scheduled` (`machinery-logistics.ts:478`, `:501-515`).
2. (F-07) Use `fuelDeliveryCostCents` for both affordability checks (`:314-315`, `:552-553`).
3. (F-08) Add bounded `deliveryDay` to `refuel` and carry it into `nextMorning`/the scheduled item, with an early/late fee if the design wants a timing tradeoff.
4. (F-03) Apply `rationedSupplyQuantity` to `fuel_delivery` at order or settle time and refund the undelivered prepaid amount through a balanced posting (mirror `supply-shocks.ts:418-444`).
