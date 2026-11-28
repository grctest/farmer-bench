# Findings and fixes — calf-piglet-product farmer

**Evidence legend.** `[SV]` source-verified. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed reference artifact. No live model provider was invoked.

## F-01 — HIGH (open): `piglet` catalog row has no species mapping
`[SV][RP]` `livestock.json:131-145` defines a sellable-looking `piglet` product at 5000c/head, but `speciesForLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:104-130`) has no `piglet` case, so `isMappedLivestockProduct` is false and `sellLivestockProduct:409-418` returns `INVALID_SALE`. `animals.json:102` lets `process_livestock` mint the lot, so inventory can be stranded. Seed-1 probe: `INVALID_SALE` / "catalogued livestock product has no source species mapping".
**Fix:** add `case 'piglet': return 'swine'` (and update `speciesIdsForLivestockProduct` / wean write-off sets), then assert a minted piglet lot settles cash in a seed-1 regression.

## F-02 — MEDIUM (open): no young-stock sale opportunity in observation
`[SV][RP]` `buildSalesObservationSlices` has no product-lot slice; seed-1 `get_observation` published only `energyExport` under `sales`.
**Fix:** publish `productId`, lot id, quantity and `enablingTool:'sell_product'` for young-stock lots.

## F-03 — LOW (open): provisional price provenance is undisclosed to the agent
`[SV]` Both `beef-calf` (150000c/head) and `piglet` (5000c/head) are `source:'estimate'`, `confidence:'low'` in the catalog; `sell_product` result data does not echo provenance.
**Fix:** include the catalog provenance/source in the sale result so the agent can discount the quote's authority.

## Now fixed (not counted as open)
- Piglet catalog row now exists (`livestock.json:131`); stale "no piglet row" finding resolved.
- `gradeMultiplier` is a live settlement caller (`registry-livestock-sales.ts:528,980,1231`); stale advisory finding resolved.
- Caller prices rejected explicitly before settlement (`:390-402`); seed-1 probe confirmed.
- Weaned lots avoid double head write-off (`WEANED_LIVESTOCK_PRODUCTS` at `:162-165`).

## Runtime status
All findings `[SV]`; F-01/F-02 `[RP]` executed with local Bun 1.4.5 on `seed:'1'`. `[CA]` lens delta is a proxy transform (stage 8).
