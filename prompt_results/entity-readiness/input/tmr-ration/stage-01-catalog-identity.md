# Stage 1 - Catalog identity

The `tmr-ration` row must load with price, components and species scope from catalog authority, and a caller-supplied price must be rejected.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| One catalog row exists | Pass | source-verified | `src/farmbench/catalog/data/products/feed.json` row `id: "tmr-ration"`, category `feed`, `base_price.amount_cents: 45`, unit `kg` |
| Row validates through the product schema | Pass | source-verified | `src/farmbench/catalog/products.ts#ProductCatalogSchema`; `src/farmbench/catalog/products.ts#parseProductCatalog` |
| Price is catalog authority, not caller | Pass for purchase; caller price keys are rejected by market tools | source-verified | `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`; `src/farmbench/tools/registry/inputs.ts:179-186` resolves the supplier, not a price |
| Components are catalog/engine-owned | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS` (hay, silage, cattle-grain, mineral-mix); `mix_tmr` derives its four specs at `src/farmbench/tools/registry/inputs.ts:661-687` |
| Species scope | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS.dairy_cow.required = ['tmr-ration']` |
| Supplier identity is coherent | **Fail** | source-verified | `feed.json` `supplier_id: null` and note "Made on-farm with mix_tmr"; `order_input` accepts a caller-named supplier (`inputs.ts:179-186`) and `placeInputOrder` only checks the supplier's category list (`src/farmbench/engine/input-market.ts:623-633`) |
| One identity, one meaning | **Fail** | source-verified | The same `tmr-ration` id is minted by `mix_tmr` (`inputs.ts:1105-1134`) and can be bought as an input |

## Full trace

- **Public tool:** `order_input` (`src/farmbench/tools/registry/inputs.ts`, order 51) for the purchased lot; `mix_tmr` (order 51.1) for the mixed lot.
- **Handler:** `order_input` invoke at `src/farmbench/tools/registry/inputs.ts:165-455+`; `mix_tmr` invoke at `src/farmbench/tools/registry/inputs.ts:657-1192`.
- **Mutation:** purchase schedules one `input_delivery` (`input-market.ts:895-914`); mixing consumes four component lots and appends the `TMR-<year>-<day>-<n>` lot (`inputs.ts:1083-1134`).
- **Night caller:** none for identity; the delivered lot is received by `src/farmbench/engine/input-market.ts#deliverDueInputOrders`.
- **Observation:** `tmrMixing` observation block when a mixed lot exists (`src/farmbench/engine/observe.ts:3350-3375`, `3688`).
- **Ledger effect:** order posts cash credit against `prepaid_expenses` (`input-market.ts:833-846`); delivery moves prepaid to `inventory` (`input-market.ts:1076-1092`).
- **Source symbols:** `TMR_COMPONENTS`, `SPECIES_RATIONS`, `ProductCatalogSchema`, `parseProductCatalog`, `placeInputOrder`, `deliverDueInputOrders`.
- **Evidence class:** source-verified.

## Analysis

The data contract itself is sound: a typed row loads through the shared Ajv instance, the component set is an engine constant rather than a caller argument, and dairy scope is declared on `SPECIES_RATIONS`. The identity is not sound. A product the catalog describes as on-farm-made with no supplier is still orderable because `order_input` falls back to a caller-supplied `supplier`/`supplier_id` and `placeInputOrder` checks only `supplier.product_categories.includes(product.category)`. A bought lot and a wagon-mixed lot then share `productId: 'tmr-ration'`; only the optional `components`/`tmrMix` seam distinguishes them downstream. That is the TMR-03 defect.

## Stage findings

- **TMR-03 (Medium):** `tmr-ration` is one identity for a bought and a mixed product, and its null supplier is bypassable by a caller-named supplier.
