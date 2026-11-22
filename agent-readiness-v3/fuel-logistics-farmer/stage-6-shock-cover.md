# Stage 6 - Shock cover

Intended behavior: supply-shock price and availability effects on fuel are bridged by inventory. `lat.md/events-markets.md#Supply shocks and competitors` cites `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` and `#rationedSupplyQuantity`; the persona holds stock precisely to ride out a price spike or rationing window.

## What works now

- The shock data exists. `src/farmbench/catalog/data/supply-shocks/shocks.json` defines `shock-fuel-rationing` with `category: fuel`, `price_multiplier: 1.5`, `rationing_pct: 60`, and 14-60 day duration.
- The generic helpers work. `supplyShockPriceMultiplier` (`src/farmbench/engine/supply-shocks.ts:108-127`) composes active multipliers (probe: a 1.5 fuel shock returns 1.5); `rationedSupplyQuantity` (`:158-191`) computes availability and shortfall (probe: 100 L at 50% -> 50 L available, 50 L short).
- The agent can read shocks: `get_supply_shocks` (`src/farmbench/tools/registry/advanced-systems.ts:212-247`) returns active/expired records and, for an explicit `category`, `rationingPct` and `priceMultiplier`. Seed-1 day 1 probe returned `{active:[], expired:[], severity:0}` — quiet start.
- Winter-grade inventory does bridge a different exogenous risk: `winterDiesel` removes the cold-start upset and `FUEL_GELLING_RISK` notice (`src/farmbench/engine/machinery-system.ts:121-129,733-765`). This is the one shock-like risk the persona can actually pre-buy against.

## What is broken or missing now

- **F-03 (HIGH): the fuel supply shock is never applied to fuel logistics.**
  - Price: `refuel`/`orderYardFuel`/`scheduleFuelDelivery` use hardcoded `DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L` (`src/farmbench/engine/machinery.ts:588-590`; `src/farmbench/tools/registry/machinery-logistics.ts:314-315,474-477,552-553`). No call to `supplyShockPriceMultiplier` exists in the fuel tool; its only callers are `src/farmbench/engine/input-market.ts:605` and the read-only `get_supply_shocks` tool. A 1.5x fuel shock therefore leaves the delivered price unchanged.
  - Availability: the rationing pass at `src/farmbench/engine/supply-shocks.ts:385` explicitly skips any scheduled order whose `kind !== 'input_delivery'`. Fuel orders use `kind: 'fuel_delivery'` (`machinery-logistics.ts:507`), so `rationedSupplyQuantity` never cuts them. `deliverDueFuel` (`machinery-system.ts:407-483`) settles the full quantity regardless of active shocks.
  - Result: the catalog shock is reported by `get_supply_shocks` but has zero mechanical effect on the price or litres the quartermaster pays for. Inventory built before a shock provides no price or availability advantage.
- **F-05 (MEDIUM): the warning is not in the observation stream.** A fuel shock appears only if the agent calls `get_supply_shocks` with the right category; there is no alert before a window and no shock-aware burn forecast.
- **F-09 (LOW): the quote is also disconnected from the catalog price index and macro coupling** that `input-market.ts:605+` applies, so "price effects" beyond the inert shock do not reach fuel either.

## Exact fixes

1. (F-03 price) In `src/farmbench/tools/registry/machinery-logistics.ts`, derive the per-litre quote from the `diesel` catalog product through the shared shock/macro quote helper used at `src/farmbench/engine/input-market.ts:605`, keyed on `productId: 'diesel'` and `category: 'fuel'`. Apply `supplyShockPriceMultiplier` before the bulk-tier rebate.
2. (F-03 availability) Extend the rationing pass in `src/farmbench/engine/supply-shocks.ts:385` to include `fuel_delivery`, or apply `rationedSupplyQuantity` inside `deliverDueFuel` (`machinery-system.ts:407-483`) with a balanced refund for undelivered litres (mirror `supply-shocks.ts:418-444`). Emit a `FUEL_RATIONED` notice with delivered vs ordered litres.
3. (F-05) Add active fuel-shock price/rationing fields to the observation fuel view with an enabling-tool hint (stage 1 fix).
4. (F-09) Remove the hardcoded 120c/L constant from the pricing path once the catalog quote is wired.
