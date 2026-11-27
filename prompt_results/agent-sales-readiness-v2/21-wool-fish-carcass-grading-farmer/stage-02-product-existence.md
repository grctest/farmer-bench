# Stage 2: Product existence

**Auditor question.** Is each documented animal product in the catalog and reachable by a public sale tool?

## Design claim

Wool, fish and graded carcasses should be catalogued products saleable through public tools.

## Source-verified evidence

`src/farmbench/catalog/data/products/livestock.json:83` (`wool`, 113c/lb) and `:163` (`graded-carcass`, 210c/lb) exist; a `src/`-wide catalog search finds **no** `fish` product row. `engine/animal-enterprises.ts#harvestFishPond` (`:836-841`) mints a lot with `productId:'fish'`; `tools/registry/crop-animal-expansion.ts#sell_fish` (`:600-623`) is the dedicated dispatcher tool. `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`:399-403`) rejects non-livestock/unknown ids with `UNKNOWN_ID`, and `isMappedLivestockProduct` (`:166-174`) has no fish mapping, so `sell_product product=fish` cannot settle.

## Runtime / artifact evidence

Tool schema fallback lists `sell_fish` with `['action','quantityLb']` and `harvest_fish_pond` with `pondId` (`tools/input-schema-fallbacks.json`), so the dedicated route is reachable. No fish sale occurred in the seed-1 probe.

## Verdict

**PARTIAL — wool and graded-carcass are catalogued and saleable; fish is real inventory but off-catalog and only reachable through a dedicated alias tool.**

## Fix

Add a provisional `fish` product row with provenance, route `sellFish` through the catalog quote, and keep `sell_fish` as an alias that reports the resolved catalog price.

