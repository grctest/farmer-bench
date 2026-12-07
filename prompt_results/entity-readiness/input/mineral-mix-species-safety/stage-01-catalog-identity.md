# Stage 1: Catalog identity

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Cattle mineral row | `mineral-mix`, feed, 200c/kg | `catalog/data/products/feed.json:68-83` | source-verified |
| Sheep mineral row | `sheep-mineral`, feed, 240c/kg, "copper-free" | `feed.json:84-99` | source-verified |
| Distinct ids | two separate product ids | `feed.json` | source-verified |
| Copper composition | engine catalog, `copperMgPerKg` | `engine/livestock-nutrition.ts:85-86`, `FEED_COMPOSITION_CATALOG` | source-verified |
| Caller composition | feed uses `lot.productId`, not caller labels | `tools/livestock/registry-livestock.ts:700-705` | source-verified |
| Price authority | catalog base drives the order quote | `engine/input-market.ts:661,770-812` | source-verified |

Both products load as distinct feed SKUs with distinct prices and notes; the copper distinction (`sheep-mineral` copper-free, cattle mineral toxic to sheep) is documented. A caller cannot declare a different composition: the species/dose assessment is keyed on the persisted `lot.productId`.

The copper level itself is not a catalog field. It lives in `FEED_COMPOSITION_CATALOG` inside the engine, so an agent reading the product catalog sees the note, not the numeric copper content.

**Stage 1 verdict: Partially functional.** Distinct identity and price hold; composition is engine-only.
