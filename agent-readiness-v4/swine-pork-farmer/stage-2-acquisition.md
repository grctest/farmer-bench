# Stage 2 — Acquisition (v4)

**Works.** `buy_livestock({species:'pig',head,housing})` resolves through `canonicalSpeciesId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`), feed/minerals `order_input` no longer collide on notice ids (SP-F1 FIXED), and `mix_tmr` is available. The `fodder-roots` SKU is buyable (`src/farmbench/catalog/data/feeds/feed.json`) and unknown components are rejected (`src/farmbench/tools/livestock/registry-livestock.ts:335-348`, SP-1 FIXED).

**Caveat.** Opening herds start with `waterReserveL: 0` and no day-1 urgency alert (SP-19); a probe in v3 saw 40 pigs fall to 22 before feed arrived. `declarative components` still consume only one lot (SP-17). Source-verified, runtime not re-probed.
