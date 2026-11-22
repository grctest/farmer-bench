# Stage 2 - Bulk tiers

Intended behavior: bulk diesel deliveries earn discount tiers. `lat.md/machinery-labor.md#Fuel and logistics` cites `src/farmbench/engine/machinery.ts#fuelBulkDiscountRate` and `#FUEL_BULK_DISCOUNT_TIERS` as the pricing path, with `refuelToolEntry` as the public buy path.

## What works now

- Tiers are real and reachable. `FUEL_BULK_DISCOUNT_TIERS` is `[{minLitres:1000, discountRate:0.05},{minLitres:500, discountRate:0.02}]` at `src/farmbench/engine/machinery.ts:555-558`; `fuelBulkDiscountRate` (`:562-570`) and `fuelDeliveryCostCents` (`:573-580`) apply them.
- Seed-1 probe through `invokeTool(session, 'refuel', {litres})`:
  - 400 L -> `discountRate 0`, cost 54,000c.
  - 500 L -> `discountRate 0.02`, cost 66,150c (gross 67,500c, 1,350c discount).
  - 1,000 L -> `discountRate 0.05`, cost 128,250c (gross 135,000c, 6,750c discount).
  - Direct calls confirm the break points exactly: rate(499)=0, rate(500)=0.02, rate(999)=0.02, rate(1000)=0.05.
- The discount is computed in `scheduleFuelDelivery` (`src/farmbench/tools/registry/machinery-logistics.ts:454-527`, discount at `:476-477`) and reported back in the tool data (`discountRate`, `discountCents`). Cash is actually debited the charged amount; the scheduled item's `amountCents` carries it forward to settlement.

## What is broken or missing now

- **F-01 (CRITICAL): two tier buys in one tick crash the run.** `scheduleFuelDelivery` builds its id at `src/farmbench/tools/registry/machinery-logistics.ts:478` as `FUEL-${machineId}-${state.clock.ticks}`. Two `refuel` calls at the same tick both create `FUEL-YARD-0`. Probe: after calls of 400 L and 500 L at tick 0, `scheduled` held two identical ids and the next `end_phase` threw `state contains duplicate scheduled item IDs` from `assertUnique` (`src/farmbench/engine/state/invariants.ts:844`) via `assertStateInvariants`. A quartermaster buying several bulk loads in one round cannot proceed.
- **F-09 (LOW): price ignores the catalog and every macro/shock adjustment.** `fuelDeliveryCostCents` uses hardcoded `DIESEL_PRICE_CENTS_PER_L = 120` + `FUEL_DELIVERY_FEE_CENTS_PER_L = 15` (`machinery.ts:588-590`), while `src/farmbench/catalog/data/products/fuel.json` publishes base 118c/L with a 15c/L delivery quote adjustment and `price_index: diesel`. The catalog-backed, macro-adjusted, shock-aware quote in `src/farmbench/engine/input-market.ts:605+` is never used by `refuel`.
- **F-07 (LOW): the affordability gate is stricter than the debit.** `orderYardFuel` checks `litres * (120+15)` at `src/farmbench/tools/registry/machinery-logistics.ts:552-553`, but `scheduleFuelDelivery` charges the discounted `fuelDeliveryCostCents(litres)` at `:476`. A near-cash-constrained buyer can be rejected for a load it could pay for.
- **F-02 (HIGH, cross-stage): the rebate never reaches the dominant fuel cost.** The scheduler's flat `fuel` posting (`src/farmbench/engine/scheduler/index.ts:937,1149`) is unaffected by what the agent paid per litre, so a 5% tier break only discounts the delivery line, not work-order fuel expense. See stage 5.

## Exact fixes

1. (F-01) Make delivery ids run-unique. In `src/farmbench/tools/registry/machinery-logistics.ts:478`, replace the tick-only id with a monotonic or core-id-based value, e.g. a `createId`-based scheduled id, or `` `FUEL-${machineId}-${state.clock.ticks}-${nextFuelSequence(state.scheduled)}` `` where `nextFuelSequence` counts existing `FUEL-` ids; guard `scheduleFuelDelivery` with a duplicate-id assertion before appending at `:501-515`.
2. (F-09) Source the per-litre quote from the catalog product `diesel` through the shared quote helper in `src/farmbench/engine/input-market.ts`, passing productId/category so macro and shock multipliers apply; keep the tier rebate as a post-quote adjustment.
3. (F-07) Change the funds checks at `machinery-logistics.ts:314-315` and `:552-553` to use `fuelDeliveryCostCents(litres)` (the actual charge).
4. (F-02) Route the work-order fuel posting through the same delivered-fuel price basis (stage 5 fix).
