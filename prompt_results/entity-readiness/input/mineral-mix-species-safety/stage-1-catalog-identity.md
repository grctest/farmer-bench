# Stage 1 — Catalog identity

## Scope

`mineral-mix` and `sheep-mineral` load with distinct copper levels and species scope; a caller-declared composition is rejected.

## Verdict

Source-verified **Exposed**; runtime not re-probed (no operator-authorised probe).

Both products exist as distinct catalog SKUs with distinct ids, distinct prices and distinct composition profiles. Copper content and species scope are engine-owned and cannot be supplied as tool arguments. One caveat (MIN-03): the composition lives in an engine constant, not in the JSON product catalog.

## Evidence matrix

| # | Claim | Source | Evidence class | Result |
|---|---|---|---|---|
| 1.1 | Two distinct purchasable feed SKUs with distinct ids and prices | `src/farmbench/catalog/data/products/feed.json` (`mineral-mix` line 69, 200 c/kg; `sheep-mineral` line 85, 240 c/kg) | source-verified | present |
| 1.2 | Both SKUs resolve through the loaded product catalog and supplier | `src/farmbench/catalog/products.ts#parseProductCatalog`; `src/farmbench/catalog/data/products/manifest.json` (`coop_standard` offers `feed`, `next_morning`) | source-verified | present |
| 1.3 | Distinct copper levels (160 vs 0 mg Cu/kg) | `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG` (330; `mineral-mix` 331-344, `sheep-mineral` 345-349) | source-verified | present |
| 1.4 | Distinct species scope (`beef_cow_calf/feedlot/dairy_cow` vs `sheep`) | `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG` | source-verified | present |
| 1.5 | Copper authority is derived from the catalog profile, not a caller label | `src/farmbench/engine/livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL` (82) reads `FEED_COMPOSITION_CATALOG['mineral-mix'].copperMgPerKg`; `assessCopperPoisoning` (558) reads `FEED_COMPOSITION_CATALOG[input.productId]` | source-verified | present |
| 1.6 | Closed tool schema rejects an unknown caller `copperMgPerKg`/composition argument | `src/farmbench/tools/registry.ts#fallbackInputSchema` (449) sets `additionalProperties: false`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252) validates against it | source-verified | present |
| 1.7 | Composition tests pin the numbers | `tests/ration-copper-safety.test.ts:92-133`, `tests/unit/engine/chunk-t6-copper.test.ts:131-162` | committed-artifact | pass on record |
| 1.8 | Composition and species scope are **engine-only**; `feed.json` does not carry them | `FEED_COMPOSITION_CATALOG` is a literal in `livestock-ration.ts:330-349` | source-verified | caveat MIN-03 |

## Complete trace

| Leg | Value |
|---|---|
| Public surface | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`, order 51) reads `context.catalog.products.products` |
| Handler | `order_input` invoke (`inputs.ts:155-470`) resolves `context.catalog.products.products.find(c => c.id === productId)` |
| Mutation | None at catalog stage: catalog is read-only data |
| Night caller | `deliverDueInputOrders` only instantiates the lot after delivery (`src/farmbench/engine/input-market.ts:1041`) |
| Observation | `get_inventory` / `get_observation` expose inventory lots and catalog-backed reads |
| Ledger effect | None at catalog identity; purchase ledger is stage 2 |
| Catalog identity symbols | `feed.json:69` (`mineral-mix`), `feed.json:85` (`sheep-mineral`), `livestock-ration.ts#FEED_COMPOSITION_CATALOG` (330), `livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL` (82) |
| Evidence class | source-verified (source trace); committed-artifact (tests); runtime not re-probed |

## Notes

- `mineral-mix` has `price_index: null` and `supplier_id: coop_standard`; the unindexed price passes through `macroAdjustedUnitPriceCents` unchanged (`src/farmbench/engine/input-market.ts:772`), so the catalog base price is the live price authority.
- `FEED_COMPOSITION_CATALOG` is a TypeScript literal, not loaded from the JSON feed catalog. A catalog operator editing `feed.json` cannot change the copper level or species scope; that is MIN-03.
- Stage-1 gate status: **Exposed** (source-complete). No runtime probe.
