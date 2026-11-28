# Stage 3 — Species mapping

The catalog `piglet` id has no species mapping, so it is explicitly unsellable. This is the main open gap.

**Verified `[SV][RP]`.** `speciesForLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:104-130`) maps `eggs`/`spent-hens`→layer, `milk`→dairy_cow, `wool`/`lamb`→sheep, `pork`→swine, `beef-calf`/`cull-cow`→beef_cow_calf, `graded-carcass`→feedlot, `meat-chicken`→broiler, `weaned_lamb`→sheep and `weaned_piglet`→swine. There is no `case 'piglet'`. `isMappedLivestockProduct('piglet')` is therefore false, and `sellLivestockProduct` rejects it at `:409-418` with `INVALID_SALE` / "catalogued livestock product has no source species mapping". Seed-1 probe confirmed exactly that code and reason.

**Why it matters `[SV]`.** `animals.json:102` already lists `piglet` among swine products, so `process_livestock` can mint a `piglet` lot; the animal exists and the lot can exist, but no sale path accepts it. The only mapped piglet id, `weaned_piglet`, is in `WEANED_LIVESTOCK_PRODUCTS` (`:162-165`) and is not a catalog product, so an agent cannot quote it through the catalog-driven `sell_product` path.

**Fix.** Add `case 'piglet': return 'swine'` to `speciesForLivestockProduct` (and `speciesIdsForLivestockProduct` if needed), then decide whether `piglet` belongs in `WEANED_LIVESTOCK_PRODUCTS` (no head write-off) or should write off head like other young-stock sales. Add a unit test asserting a minted piglet lot settles to cash.
