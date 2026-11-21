# Stage 1 - Orientation

**Does the agent see shortages, pending orders, and supplier state before planting?**

## Intended behavior

`lat.md/machinery-labor.md#Inputs and upkeep` describes input prices, supplier shocks, stock caps, seed deposits, and refuge checks as the constraints on input purchasing. `lat.md/tools.md#Observations` promises a `pendingInputs` view of "paid-but-undelivered input orders with their due day so agents do not plant before seed arrives." `src/farmbench/engine/observe.ts#buildObservation` is the projection point. A well-supplied agent should be able to open a run, see that it holds no seed, see any seed order still in transit with its ETA, and see supplier state before committing to a planting date.

## What works now (probe/code verified, seed 1)

- `buildObservation` publishes `pendingInputs` with `productId`, `quantity`, `dueDay`, and `dueYearIndex` (`src/farmbench/engine/observe.ts#buildObservation:643`, built at `:740-758`; type at `:484-489`). Probe: a forward `order_input` for 100 `seed-corn` with `deliveryDay: 60` produced `pendingInputs: [{productId:'seed-corn', quantity:100, dueDay:60, dueYearIndex:0}]` on day 1, and an empty list again on day 60 after the lot arrived.
- `deliverDueInputOrders` creates the inventory lot with its seed lot and specialty identity on the morning tick (`src/farmbench/engine/input-market.ts#deliverDueInputOrders:873-958`). Probe: at day 60 the corn lot held quantity 100 with its stamped `seedLot`.
- `get_supply_shocks` is exposed and returns `{active, expired, severity}` (plus per-category `rationingPct`/`priceMultiplier` when a category is supplied) from the live shock records (`src/farmbench/tools/registry/advanced-systems.ts:209-249`; `src/farmbench/engine/supply-shocks.ts#activeSupplyShocks:84-92`). It works; it is simply empty for seed 1 (see F-02).
- `get_observation` exposes `inventory`, `cashFlow`, `fields`, `notices`, `workOrders`, and an `opportunities` list, so the agent can see that no seed lot is on hand.

## What is broken or missing now

- **F-06 (Medium): no supplier-state view.** `get_input_market` does not read catalog suppliers or farm state. Its handler (`src/farmbench/tools/registry/markets.ts:1620-1644`) only pipes caller arguments through `inputAvailability` and `bulkDiscountCents`, so `get_input_market({productId:'seed-corn'})` returned `{"available":0,"discountCents":0}`. The agent cannot see the co-op's lead time, bulk tiers, strike/price-shock exposure, or current quote - the exact data a seed buyer needs to decide when to order.
- **F-01 (High): no shortage signal at planting.** `pendingInputs` tells the agent what is coming, but nothing tells it that planting without seed will silently use a synthetic cost instead of real seed (see `stage-7-profit.md`). A shortage is therefore not a visible constraint; it is a pricing footnote.
- **F-02 (High): shock state is structurally empty for seed.** No shock record can target seed (see `stage-4-shocks.md`), so `get_supply_shocks` gives a true but useless empty view for this persona.

## Exact fixes

1. Rewrite `get_input_market` (`src/farmbench/tools/registry/markets.ts:1620-1644`) to read `context.catalog.products.supplier_policies` and `state.supplyShocks`, returning per-supplier `delivery`, `bulk_discounts`, `stock cap` from `INPUT_STOCK_CAPS`, `strike_exposure`, `price_shock_events`, and the live quoted unit price for a requested `product`. Keep the pure helper outputs as fields, not the whole result.
2. Add an `enablingTool: 'order_input'` hint to a plant result when `matchingSeedQty < seedUnits` (paired with the F-01 block), and surface a "no seed on hand / order in transit" alert in `buildObservation` when a field is ready but has no matching seed lot.
3. Once F-02 data is added, have `get_supply_shocks` filter/flag `category: 'seed'` so the agent sees rationing and multiplier before ordering.
