# Stage 4 - Purchased input (electricity)

Persona move: "I need electricity as an input - buy it from the input market like seed or diesel."

Docs consulted: `lat.md/catalog-domains.md#Products, markets, and finance`, `lat.md/marketing-channels.md#Input market quote derivation`, `lat.md/marketing-channels.md#Input market read extras`, `lat.md/tool-catalog.md#Money and risk`.

## What works

- The row loads and validates: `electricity` is a `utility` product with `base_price 12 cents / kWh`, `price_index: null`, `supplier_id: null`, `estimate`/`low` provenance - `src/farmbench/catalog/data/products/utility.json` (`:5-16`). The product manifest declares the `utility` category - `src/farmbench/catalog/data/products/manifest.json` (`:3-15`).
- The input-market read lists it: `get_input_market` quotes **every** catalog product through `inputMarketQuote` - `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`:2029-2057`). The quote shows a 12 c/kWh unit price and provenance.
- `INPUT_STOCK_CAPS` has a `utility: 1_000_000` cap, so the stock machinery anticipated utility orders - `src/farmbench/engine/input-market.ts` (`:274-285`).

## What is broken or missing

**It is not buy-only - it is unbuyable.**

1. **No supplier sells `utility`.** `order_input` resolves `supplierId = caller supplier || product.supplier_id`, then finds a supplier policy by id - `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`:179-186`). `electricity.supplier_id` is `null`, and no policy in `manifest.json` (`:46-151`) lists `utility` among its `product_categories` (coop covers seed, fertilizer, crop protection, feed, bee supply, bedding, housing, soil amendment; the others cover chemical, feed, fuel, livestock). With no supplier argument the call returns `UNKNOWN_ID { supplierId: null }`; with `supplier: coop_standard` it returns `VALIDATION_ERROR` "supplier does not offer this product category" (`input-market.ts#placeInputOrder`, `:624-634`).
2. **The read says available 0.** `inputMarketQuote` computes stock as 0 when the supplier is undefined (`src/farmbench/tools/registry/market-input-quote.ts`, `:143-157`), so the market board honestly shows the row as unavailable - but it is still listed with a price, which reads as a purchasable input.
3. **Nothing consumes the `electricity` product.** A repository search finds the id only in `utility.json`, `INPUT_STOCK_CAPS`, and one counterfactual lens fixture (`src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`, `:637-643`) that fabricates a `CF-POWER-LOT` with `productId: 'electricity'` to price inventory NAV. No engine system reads an electricity inventory lot.
4. **The live power prices do not come from this row.** The power seam uses `POWER_BUY_CENTS_PER_KWH = 8` (`power-system.ts`, `:60`), irrigation uses `water.json`'s 12/11 c/kWh (`:11`, `:22`) through `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12` (`water-rights.ts`, `:104`), and `catalogPowerPrices` is never given catalog data (F54-M3).
5. **The utility supply shock is inert.** `shock-grid-outage` targets `utility` and substitutes `generator` (`src/farmbench/catalog/data/supply-shocks/shocks.json`, `:55-71`), but there is no orderable utility product and no `generator` product (generator is an infrastructure/automation asset kind).

## Fix

Pick one story and make it true:

- **Purchased-input story:** add a `utility` supplier to `manifest.json`, wire `electricity` into a real consumption seam (e.g., automation load or irrigation pumping draws kWh from inventory before posting `utilities`), and make the power/water tariffs read the catalog row through `catalogPowerPrices`.
- **Expense story:** remove the `electricity` product, the `utility` stock cap and the utility supply shock, and document that electricity is an account (`utilities`) plus the net-metering meter, never an inventory SKU. This matches what the code actually does today.

Either way, the `powerLens` fixture should use a real catalog product or a clearly synthetic id rather than implying an electricity lot is a tradable input.

## Evidence summary

- Works: catalog load + market listing of the row.
- Dead: `order_input` supplier resolution (`inputs.ts`, `:179-186`); no consumer; no supplier; shock has no target; prices diverge.
