# Stage 4 - Bulk inputs

Intended behavior: an agent should be able to request a product, quantity, supplier and delivery timing, get an honest fill against supplier stock caps and shock rationing, pay once, and receive a dated inventory lot. `lat.md/tool-catalog.md#Tool catalog#Markets and logistics` assigns input buying to `inputsToolEntries`; `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep` names `supplierOrderFill`, `INPUT_STOCK_CAPS`, and the shock probabilities; `lat.md/tools.md#Agent tools#Observations` promises `pendingInputs`.

## What works now

- `order_input` (`src/farmbench/tools/registry/inputs.ts:26`, handler at `:36`) is fully wired into `placeInputOrder` (`src/farmbench/engine/input-market.ts:479`). Seed-1 probes confirmed product/supplier resolution, quantity, `deliveryDay` forward date, `supplierStockUnits`, seed-lot options, and seed-context pass-through.
- Bulk discounts and honest fills work. Probe: fertilizer-n 50 lb -> 10% tier (275c off 2,750c); 10 lb -> 4% tier (22c off 550c); a 1,000 lb request with `supplierStockUnits:30` returned `PARTIAL_FILL` of 30 lb at full unit price (no tier because fulfillable 30 < 50 minimum). `bulkDiscountCents` (`:219`) applies only to the fulfilled quantity (`:651-659`).
- Delivery scheduling and settlement are real: scheduled `input_delivery` items are created at `:754-767`, prepaid/cash posted at `:768-780`, and `deliverDueInputOrders` (`:873`) books them into inventory on a morning tick (with a late notice catch-up). `pendingInputs` exposes them in observation (stage 1).
- `cancel_input_order` and `relicense_seed` are exposed (`inputs.ts:302`, `:325`) for undoing or repairing orders.

## What is broken or missing now

F-07 (MEDIUM): "buy chemicals in bulk" has no discount. The supplier manifest (`src/farmbench/catalog/data/products/manifest.json`) gives bulk tiers only to `coop_standard` (10/25/50 units at 4/7/10%); `chemical_dealer` (all crop_protection) and `fuel_terminal` (fuel) have empty `bulk_discounts`. Seed-1 probe: 60 L of herbicide-broadleaf -> `discountCents 0`. The persona's stated edge across "fuel, fertilizer, and chemicals" is only supported for fertilizer (and seed/feed/bedding/etc. via the co-op).

F-08 (LOW): the bulk thresholds are trivial relative to `INPUT_STOCK_CAPS` (`src/farmbench/engine/input-market.ts:234`): fertilizer cap 1,000,000 lb, seed 20,000,000, versus a 50-unit tier. Caps are high enough that stock-out friction never binds in routine play; the "within stock caps" constraint is effectively absent. This is noted as provisional in the code comments (`:229-233`).

F-11/F-10 (see stage 6): every order is prepaid at order time (`:687-696`, `:768-780`), so there is no supplier-credit or payable-on-delivery decision and no carrying cost once received.

## Exact fixes

1. Add bulk tiers to `chemical_dealer` and `fuel_terminal` in `src/farmbench/catalog/data/products/manifest.json` if the persona is meant to arbitrage chemicals and fuel, keeping units and basis-point thresholds explicit; or scope the persona documents accordingly.
2. Calibrate `INPUT_STOCK_CAPS` (`src/farmbench/engine/input-market.ts:234`) and tier thresholds so caps can bind for genuinely bulk forward buys; publish the resulting headroom through the fixed `get_input_market` (F-01).
3. No tool-surface changes are needed for `order_input` itself - product, quantity, supplier, timing, and fill are already expressible.
