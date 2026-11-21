# Stage 6 — Sale

## Intended behavior

`lat.md/marketing-channels.md` and `lat.md/events-markets.md#Markets and prices` describe sale paths that settle against inventory lots, with `lat.md/finance.md#Ledger` requiring balanced postings. `lat.md/enterprise-economics.md#Chains and sale paths` says sale paths resolve a lot's settled value and grade so quality premiums reach cash. `lat.md/livestock-systems.md#Routine procedures` describes `sellFish` as the last step of the pond cycle; v1/v2 reported that cash did post but at a structurally unprofitable flat price.

## What works now

- `sellFish(state, quantityLb, clock)` exists (`src/farmbench/engine/animal-enterprises.ts:661-710`), validates a positive safe-integer quantity (`INVALID_QUANTITY`, `:667-669`), finds all `productId === 'fish' && unit === 'lb'` lots (`:670-672`), and rejects an oversell with `INSUFFICIENT_INVENTORY` (`:673-676`).
- It consumes lots FIFO (`:677-686`) and posts a balanced `cash` debit / `livestock_sales` credit (`:688-695`), re-deriving `finance.cashCents` from the ledger (`:704-707`). Probe: selling a 60 lb lot returned 10,800¢ and increased cash; a 77 lb lot returned 13,860¢.
- `sell_fish` is registered in the `markets` domain with phase `M/A/E` and a usable generated schema including `quantityLb` (`src/farmbench/tools/registry/crop-animal-expansion.ts:480-503`; probe `exportToolSchemas()` confirms `quantityLb`).
- Harvest explicitly names `sell_fish` as the `enablingTool` (`src/farmbench/tools/registry/crop-animal-expansion.ts:463-467`), and `lifecycle-chains.ts` lists `sell_fish` as the sale duty of `AQUACULTURE_SEASON_CHAIN` (`src/farmbench/engine/lifecycle-chains.ts:346-351`).
- Sale is additive: only inventory, ledger, and `finance.cashCents` change; no other seam is touched (`src/farmbench/engine/animal-enterprises.ts:696-709`).

## What is broken or missing now

- **Sale price is a flat engine constant.** `revenueCents = quantityLb * FISH_CENTS_PER_LB` with `FISH_CENTS_PER_LB = 180` (`src/farmbench/engine/animal-enterprises.ts:31,687`). The lot's `valueCents` and `grade` computed at harvest (`:570-576`) are ignored. This is both the F1 economics defect and a new quality-to-cash gap: a grade-A cared lot and grade-C neglected lot sell for the same price per pound. (F1 + N6)
- **No catalog price source.** `PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts`) and `SOURCE_REGISTER` have no fish row and no catalog JSON mentions fish; the 180¢ price is invisible to `loadCatalogBundle`/`hashCatalogBundle` (`lat.md/catalog.md#Catalog bundle`). The brief explicitly lists fish price/catalog data as still open. (F7)
- **Caller cannot choose a lot or honor a price.** `sell_fish` takes only `quantityLb`; with multiple lots it consumes FIFO (`:679-686`). All fish lots price identically, so this is currently harmless, but it diverges from the lot-id-based settlement described in `lat.md/events-markets.md#Markets and prices` (`sellSpotLot`) and `lat.md/enterprise-economics.md#Chains and sale paths`.
- Grade/pricing divergence means the `FISH_GRADE_HEALTH_THRESHOLDS` table (`src/farmbench/engine/animal-enterprises.ts:41-45`) is cosmetic; there is no premium for care.

## Exact fixes

1. Reprice `FISH_CENTS_PER_LB` (or make it catalog-backed) so `FISH_LB_PER_FINGERLING * price > FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING` (`src/farmbench/engine/animal-enterprises.ts:27-31`), and export/assert a positive `pondGrossMarginCentsPerFingerling()` in `tests/unit/engine/crop-animal-expansion.test.ts`.
2. Price each consumed lot from its settled `valueCents`/`grade` (mirroring `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`) rather than the flat multiplier at `src/farmbench/engine/animal-enterprises.ts:687`, so grade A/B/C reaches cash.
3. Accept an optional `lotId` in `sell_fish` and route to a lot-specific sale helper, matching the `sellSpotLot` pattern in `lat.md/events-markets.md#Markets and prices`.
4. Move the fish price into `src/farmbench/catalog/data/livestock/aquaculture.json`, register it in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`, and feed it through `loadCatalogBundle` so provenance hashing covers it.
