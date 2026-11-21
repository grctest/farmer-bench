# Stage 5 — Monetization

**Question:** Is there any tool that turns recorded block yield into an inventory lot, a sale, or recognized NAV inside 365 days — or is `perennialStandValueCents` the only payoff?

**Answer:** A lot-minting tool now exists and works (`harvest_perennial_block`, FIXED), but the persona cannot use it within the season (bearing age exceeds the horizon), and — critically — **the minted lot cannot be sold** through any registered sale tool. The "saleable fruit lot" claim in Wave B is incomplete at settlement.

## Intended design

`lat.md/crop-operations#Valuation and moisture` names `perennialStandValueCents` as the stand-value pricer; `#Hauling and storage` and `#Quality grading` describe moving graded lots into inventory; `lat.md/crops#Yield and harvest` points to `harvestToInventory` creating lots. `lat.md/tool-catalog#Markets and logistics` says `sell_spot` settles a graded lot by id; `lat.md/events-markets` confirms `sell_spot` "settles the explicitly graded lot by id through `sellSpotLot`." `lat.md/crops#Orchard and perennial husbandry` now states blocks "can be harvested into a saleable fruit lot or removed to release the capital."

## What works now

- **FIXED (B-02): a real harvest→lot seam exists.** `harvestBlock` (`src/farmbench/engine/perennial-blocks.ts:375-432`) mints an inventory lot with `productId: block.cropId` (apple/grape/peach/cherry), `unit:'lb'`, a grade, and a `valueCents` derived from `acres × yieldLbPerAcreAtBearing × qualityFactor × priceCentsPerLb × gradeFactor` (`:392-416`). It is registered as `harvest_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:97-119`). Probe on an engine-aged bearing block: `OK`, lot `FRUIT-F-001-0` with `productId:'apple'`, `quantity:612,000 lb`, `valueCents:23,409,000`, `grade:'US No. 2'`, `saleRedirect:['sell_spot']`.
- **FIXED (B-01): an unharvested block has holding value** via the `structures` NAV bucket (`src/farmbench/engine/scoring.ts:115-118`), so a bearing block is not worth zero even before harvest.
- The generic crop-sale plumbing is real: `sell_spot` (`src/farmbench/tools/registry/markets.ts:156-...`) settles a lot by `lotId` through `sellSpotLot` (`src/farmbench/engine/markets.ts:367-476`) and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:104-172`), which lets a graded lot settle at its own book value when a market quote exists.

## What is broken or missing now

1. **The lot is not actually sellable (NEW, N-01 — critical).** `harvestBlock` advertises `saleRedirect: ['sell_spot']`, but `sell_spot` first computes a price from the market quote or the catalog crop base price and rejects when it is non-positive: `const price = quote > 0 ? quote : (cropDefinition?.base_price?.amount_cents ?? 0); if (price <= 0) return INVALID_SALE 'no current spot quote is available'` (`src/farmbench/tools/registry/markets.ts:196-212`). There is **no market quote and no catalog crop** for apple/grape/peach/cherry — the product ids appear nowhere in `src/farmbench` outside the perennial tools/engine, and `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-59`) excludes them. Probe (evening phase): `sell_spot {crop:'apple', lotId:'FRUIT-F-001-0'}` → `INVALID_SALE "no current spot quote is available"`. `sell_product` → `VALIDATION_ERROR` with `redirect: ['sell_spot','settle_elevator']` (both require the same missing catalog price). `sell_direct` requires a catalog channel whose `crop_ids` includes the crop (`src/farmbench/tools/registry/market-channels.ts:229-265`); no channel in `src/farmbench/catalog/data/markets/markets.json:43-94` lists any fruit. Result: the lot has book value but no path to cash.

2. **The lot is unreachable within the scored year (still-open, S-01).** `harvestBlock` rejects juvenile blocks (`src/farmbench/engine/perennial-blocks.ts:387-388`), and a block established in year 0 is age 1 for all 365 scored days (`clock.yearIndex` stays 0; `src/farmbench/engine/clock.ts:122-130`). Probe: a full-season apple block at day 365 → `harvest_perennial_block → NOT_BEARING`.

3. **`perennialStandValueCents` is still the wrong asset (still-open, informational).** It values alfalfa-style `CropStand`s with `valuation.kind === 'perennial'` (`src/farmbench/engine/crop-valuation.ts:57-85`; set in `src/farmbench/engine/crop-completion.ts:518-556`), not `field.perennialBlock`. The docs' shared "perennial" word remains misleading; the orchard's NAV now comes from the structures bucket instead.

4. **No orchard quality band in crop-quality.ts (still-open).** `specialtyCropEconomicsBand`/`sugarBeetQuality` etc. (`lat.md/crops#Crop quality and rotation memory`) do not cover fruit; `harvestBlock` uses its own inline grade table, which is sufficient to mint a lot but gives the sale path no catalog quality model to price.

## Exact fixes

- Add catalog products `apple`, `grape`, `peach`, `cherry` with price profiles/base prices and `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` rows, or add a dedicated `settledLotPriceCents` fallback that treats a graded perennial lot's `valueCents` as authoritative without a market quote. Then extend `sell_spot` (and/or a new `sell_perennial_fruit`) to settle the lot, reduce inventory and post cash (`src/farmbench/tools/registry/markets.ts#sell_spot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`).
- Alternatively add a direct/food-hub channel with `crop_ids` including the four fruits (`src/farmbench/catalog/data/markets/markets.json`) so `sell_direct` can price them.
- Fix the juvenile gating question as a design decision (see stage 7): expose a pre-bearing fruit forward/contract sale, or accept and clearly flag the over-horizon dead end.
- Document explicitly in `lat.md/crop-operations#Valuation and moisture` that `perennialStandValueCents` is the forage/alfalfa valuation and orchard blocks use the structures NAV bucket.

**Severity:** Critical — this is the hard dead end: even a perfectly managed block that reaches bearing cannot convert its lot to cash, and inside one season it never reaches bearing at all. See [findings-and-fixes.md](findings-and-fixes.md) N-01, S-01, B-02.
