# Stage 1 — Identity and catalog

## Scope

Verify `seed-* / variety ids` are catalog-backed: `seed.json` has 17 `seed-*` SKUs plus 2 `plug-*` trays, `varieties.json` has 13 variety ids, and the catalog/profile loads them with state-derived price, units and provenance. A caller-supplied price or quantity is a finding.

## Verdict

**Partially functional.** Identity and catalog loading are complete and validated; an agent can discover prices, units, population bands and variety rankings. Residual gaps: `get_crop_guide.varieties` lists only engine varieties (F-S4), `realism/seed_skus.json` is an inert stub (F-S6), and variety cost premiums/discounts round to nothing on 1-cent-per-seed SKUs (F-S10).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | Input products are a validated catalog domain | `src/farmbench/catalog/products.ts#ProductCatalogSchema`; `#loadProductCatalog`; `#parseProductCatalog` | source-verified | Pass |
| Exposed | 17 `seed-*` + 2 `plug-*` SKUs in `seed.json` | `src/farmbench/catalog/data/products/seed.json` | source-verified | Pass (file contains exactly 19 rows) |
| Exposed | 13 variety ids in `varieties.json` | `src/farmbench/catalog/data/varieties/varieties.json`; `src/farmbench/catalog/varieties.ts#loadVarietyCatalog` | source-verified | Pass |
| Exposed | Closed crop-id union of 17 | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified | Pass |
| Exposed | Every crop has a matching `seed-<crop>` SKU | `src/farmbench/catalog/data/products/seed.json` vs `crop/` files | source-verified | Pass (17/17) |
| Exposed | Product id/unit/provenance validated | `InputProductSchema` in `products.ts`; `parseProductCatalog` rejects duplicate ids and dangling supplier/price-index references | source-verified | Pass |
| Reachable | Read-only discovery tools are phase `'*'` and provider-visible | `get_input_market` (`markets.ts:2531`), `get_seed_population_guide` (`w3-read-tools.ts:352`), `get_variety_ranking` (`observe.ts:1702`), `get_crop_guide` (`observability.ts:1824`), `get_inventory` (`observe.ts:478`) | source-verified | Pass |
| Executed | `order_input` looks the product up in `context.catalog` (no caller price) | `inputs.ts` `order_input` → `placeInputOrder` (`input-market.ts:595`) | source-verified | Pass |
| Executed | Variety-specific ordering re-prices from catalog premium/discount | `catalog/varieties.ts#applyPremiumMultiplier`, `#varietyOrderAvailability`; `inputs.ts:232-260` | source-verified | Pass in structure; F-S10 rounding |
| Effective | Quote is state-derived (supplier standing, shocks, macro index, stock) | `market-input-quote.ts#inputMarketQuote`; `input-market.ts#macroAdjustedUnitPriceCents` | source-verified | Pass |
| Effective | Seed `price_index` is `null` for all 19 SKUs, so macro coupling does not move seed quotes | `src/farmbench/catalog/data/products/seed.json` | source-verified | Note only |
| Effective | `seed_skus` realism rows cover all 19 products | `src/farmbench/catalog/realism.ts#assertSeedSkuCoverage`; `loader.ts:433` | source-verified | Pass, but rows carry no calibration (F-S6) |
| Observable | `get_crop_guide.varieties` lists variety choices | `observability.ts:1958` uses `varietiesForCrop(catalogCrop.id)` | source-verified | **Fail** for 4 catalog-only crops (F-S4) |
| Settled | n/a (read/catalog stage) | — | — | — |
| Repeatable | Catalog reload returns the same hashed bundle | `loader.ts#hashCatalogBundle`; `#clearCatalogCache` | source-verified | Pass |

## Trace

- **Input identity.** `seed.json` contains 17 `seed-*` rows (`seed-corn`, `seed-corn_early`, `seed-soybean`, `seed-winter_wheat`, `seed-oats`, `seed-sorghum`, `seed-sunflower`, `seed-canola`, `seed-pumpkin`, `seed-dry_bean`, `seed-barley`, `seed-potato`, `seed-sugar_beet`, `seed-alfalfa`, `seed-cover_mix`, `seed-cut_flowers`, `seed-sunflower_flowers`) plus 2 `plug-*` trays (`plug-cut_flowers`, `plug-sunflower_flowers`). `varieties.json` contains 13 ids across 9 crop ids (corn ×2, soybean, oats, potato, alfalfa, sorghum, canola ×2, cut_flowers ×2, sunflower_flowers ×2).
- **Unit forms.** Seed SKUs carry `base_price.unit` in `seeds`, `lb`, `bu` or `cell`; planting converts these through `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` (seeds/ac passthrough; lb/ac × seedsPerPound; bu/ac × poundsPerBushel × seedsPerPound).
- **Provenance.** Every seed SKU is `source: estimate`, `confidence: low`; `lat.md/catalog-domains.md` documents the provisional register and `catalog/loader.ts` validates it.
- **Price authority.** `order_input` never reads a caller price; `placeInputOrder` derives `unitPriceCents` from `product.base_price.amount_cents` × shock × macro-index (none for seed) × supplier-standing multiplier, and applies the variety premium in the handler only. Caller price-like keys are declared read-only in the inputs schema (`inputActionSchema` over `READ_ONLY_IGNORED_ARG_KEYS`).
- **Variety authority.** Engine `src/farmbench/engine/varieties.ts#VARIETIES` covers 13 crops; catalog `varietiesForCropFromCatalog` covers 9 crop ids (with the documented `corn_early` → `corn` exception). The union covers all 17 crops. `varietiesForCrop(cropId)` alone returns `[]` for `alfalfa`, `cut_flowers`, `potato`, `sunflower_flowers`.
- **Ranking.** `rankVarietiesCanonical` (`engine/varieties.ts:336`) merges engine and catalog rows by id (Map — no duplicate ids; S-3 resolved). `rankVarieties` (engine-only) has no production caller beyond canonical.
- **Availability.** `varietyOrderAvailability` returns an early-order discount (day ≤ 60) and a `demandIndex` sell-out flag; the tool always calls it with default `demandIndex = 0.5`, so `available` is always `true` and `STOCK_OUT` for variety choice is unreachable in the current handler.
- **Schema exposure.** The generated provider schema for `order_input` includes `product`, `product_id`, `quantity`, `qty`, `variety`, `varietyId`, `variety_id` and the seed-lot options. No `priceCents`/`costCents` price channel alters cash.

## Findings touching this stage

- F-S4 (Medium) — `get_crop_guide.varieties` omits catalog varieties for `alfalfa`, `cut_flowers`, `potato`, `sunflower_flowers`.
- F-S6 (Medium) — `realism/seed_skus.json` is a stub: 19 rows carrying only `value` = unit; no consumer beyond id coverage.
- F-S10 (Low) — `Math.max(1, round(1 × (1 ± pct)))` makes variety premium/discount and early-order discount inert for 1-cent-per-seed SKUs.
- F-S9 (Low) — `resolveVarietyTraits` reads the shipped JSON module rather than the run's loaded `VarietyCatalog`.

