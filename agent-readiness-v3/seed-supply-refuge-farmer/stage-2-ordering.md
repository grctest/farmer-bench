# Stage 2 - Ordering

**Are deposits, fill quantities, macro-adjusted pricing, and delivery timing live and honest?**

## Intended behavior

`lat.md/machinery-labor.md#Inputs and upkeep` states that input prices respond to macro signals, supplier shocks, and bulk purchasing, that seed orders pay a deposit, and that inputs are bounded by stock caps. `lat.md/catalog-domains.md#Operations catalogs` points to `seedRateSeedsPerAcre` as the catalog seeding-rate bridge. The intended loop: an agent orders the right seed SKU early, pays a non-refundable deposit, gets a discounted full fill, and schedules delivery before planting.

## What works now (probe/code verified, seed 1)

- `inputsToolEntries` exposes `order_input`, `cancel_input_order`, and `relicense_seed` (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries:26-503`). Product, supplier, quantity, `deliveryDay`/`delivery_day`, variety, saved-seed/quality options, and refuge arguments are all accepted (`registry/inputs.ts:36-244`); argument aliases are normalized at the dispatcher boundary (`src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `:TOOL_ARG_ALIASES`).
- `placeInputOrder` charges the full prepaid total to `prepaid_expenses`/`cash` and schedules an `input_delivery` (`src/farmbench/engine/input-market.ts#placeInputOrder:479-852`, ledger at `:768-780`, schedule at `:754-767`). The non-refundable seed deposit is reported as `depositCents` and is `SEED_ORDER_DEPOSIT_PCT = 0.1` of cost (`input-market.ts#seedOrderDepositCents:274-281`, `:271`). Probe: a 100-seed corn order returned `costCents:90, grossCostCents:100, discountCents:10, depositCents:9` (bulk tier `>=50` gives 10%).
- `seedOrderDepositCents` doubles as the cancellation fee basis: `cancelInputOrder` refunds prepaid less the seed restocking share (`input-market.ts#cancelInputOrder:312-394`), so deposit and fee are one number as documented.
- Forward timing is real: `deliveryDay` is validated to 1..365 and rolls over a year when in the past (`input-market.ts:730-753`), the result carries `etaTick`/`dueDay`/`dueYearIndex`, and the lot arrives on that morning (`stage-1-orientation.md`). Probe: `deliveryDay:60` order appeared in `pendingInputs` on day 1 and in inventory on day 60.
- `supplierOrderFill` and `inputAvailability` implement partial fill (`input-market.ts#supplierOrderFill:105-133`, `#inputAvailability:136-143`). Probe: `supplierStockUnits:30` with `quantity:100` returned `fulfilledQuantity:30` (`PARTIAL_FILL`).
- `seedRateSeedsPerAcre` converts catalog lb/bu/seeds rates to seeds per acre using published provisional seed counts (`src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre:186-199`), which backs the "right quantity" question (see F-07 for calibration status).

## What is broken or missing now

- **F-02 (High): macro-adjusted pricing and supplier shocks are inert for seed.** `macroAdjustedUnitPriceCents` (`input-market.ts:79-102`) only applies betas from `MACRO_COUPLING_BETAS` (`:36-43`) when `product.price_index` is non-null, and every seed SKU in `catalog/data/products/seed.json` declares `price_index: null`. The seeded supplier price-shock draw (`input-market.ts:633-650`) is gated on `supplier.price_shock_events === true`, and the only seed supplier `coop_standard` has `price_shock_events: null` and `strike_exposure: null` (`catalog/data/products/manifest.json:47-78`). Probe: every seed order reported `priceMultiplier:1, commodityMovePct:0, priceShockApplied:false`.
- **F-07 (Medium): provisional 1-cent economics.** Every seed SKU is priced at `1` cent per seed (or a provisional per-lb/bu floor) with `provenance.source: 'estimate'` (`catalog/data/products/seed.json`), `SAVED_SEED_PRICE_SHARE = 0.3` is provisional (`input-market.ts:263`), and `seedCountRows`/`SEED_POPULATION_BANDS` are broad estimates (`seed-populations.ts:35-97`). A 40-acre corn order costs a few dollars, so deposit timing never becomes a real cash trade-off.
- **F-03 (Medium): every order emits a spurious ETA revision.** `inputsToolEntries.order_input` appends an `INPUT_ETA_REVISED` notice whenever `(result.data.rationingPct as number) > 0` (`src/farmbench/tools/registry/inputs.ts:255-282`). `supplyShockRationingPct` returns 100 when no shock is active (`src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct:129-140`), so the guard is always true. Probe: one unshocked seed order produced `"Order rationed by supply shock; revised delivery ETA tick 4"`.
- **F-04 (Medium): invalid refuge input is a harness fault.** `placeInputOrder` calls `seedOrderRefugeCheck` without validating inputs; `refugeComplianceMet` throws `RangeError` for `totalAcres <= 0` (`src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet:227-242`). Probe: `order_input({refugeAcres:0, refugeTotalAcres:0})` returned `HARNESS_ERROR: "total acres must be finite and positive"` instead of a retryable validation rejection.

## Exact fixes

1. Add a `price_index: 'seed'` (or a new seed index) to seed SKUs and a `seed` betas row in `MACRO_COUPLING_BETAS` (`input-market.ts:36-43`), plus a sourced base price; this makes `macroAdjustedUnitPriceCents` observable. To exercise shocks, add strike/price-shock flags to a seed supplier and a seed-category shock in the catalog (F-02).
2. Change the ETA guard at `src/farmbench/tools/registry/inputs.ts:258-260` to `rationingPct < 100` (or `fulfillable < requestedQuantity`), so the notice describes a real revision.
3. Validate refuge arguments at `src/farmbench/tools/registry/inputs.ts:161-244` / `placeInputOrder:781-791`: require `refugeTotalAcres > 0`, `0 <= refugeAcres <= refugeTotalAcres`; on failure return `VALIDATION_ERROR` with `enablingTool: 'order_input'`, never a thrown `RangeError`.
4. Replace the provisional seed price/count/cap values (`catalog/data/products/seed.json`, `catalog/data/products/manifest.json`, `seed-populations.ts:35-97`, `input-market.ts:235`) with sourced bands before treating procurement as economical (F-07).
