# Stage 7 - Public sale

**Question:** call `sellLivestockProduct`; is the engine-derived quote used and are caller prices rejected?

## The tool chain

`sell_product` (`src/farmbench/tools/registry/markets.ts:912-1134`) is the public entry. It:

1. redirects raw crop lots to crop-sale tools (`962-985`);
2. runs apiary, lien, graded-lot, contract-review and residue gates (`986-1074`);
3. calls `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` with `{...input, product}` (`1077-1081`);
4. posts spot-sale friction on the settled revenue (`1095-1133`).

`sellLivestockProduct` (`registry-livestock-sales.ts:476-1630`):

- rejects any caller price key in `PRODUCT_PRICE_ARGS` before looking at inventory: `INVALID_SALE`, `reason: 'product price is catalog-controlled'` (`518-530`; key set `206-217`);
- quotes the base from the catalog only: `livestockProductBaseQuoteCents(product)` -> `settledLotPriceCents` (`677-683`);
- applies the post-base stages exactly once: `settlementStageMultiplier = (1 + certificationPct/100) * welfareMultiplier * honeyGate * eggStages` (`1226-1230`), then `baseRevenueCents` (`1242-1245`);
- posts the sale through `livestockSaleBookValueEntries` + `postLedgerEntry` (`1487-1497`), with the cash mirror recomputed from the ledger (`1499-1518`).

## Probe evidence (seed 1)

- P7: `sell_product {product:'eggs', qty:10, priceCentsPerUnit:9999}` -> `INVALID_SALE`, `{field:'priceCentsPerUnit', reason:'product price is catalog-controlled'}`.
- P7: `manage_livestock {action:'sell', head:1, priceCentsPerHead:999999}` -> `OK`, engine `priceCentsPerHead:124`, caller value echoed in `ignoredArgs`.
- P3: after feed/water and two nights, `sell_product {product:'eggs', qty:10}` -> `OK`, `priceCentsPerUnit:320`, `priceUnit:'dozen'`, `revenueCents:277` (base 267 x welfare 1.039 at score 82).
- P4: `sell_product {product:'spent-hens', qty:1}` with the herd alive -> `OK`, `welfareScore:80`, `welfareMultiplier:1.034`, revenue 155c vs 150c book.

Caller prices are rejected or echoed; the engine quote is what settles. This matches `lat.md/marketing-channels.md#Direct channels` ("Every path prices from engine state").

## What is broken or missing

### F1 (High) - processed lots regain/lose the band (see stage 3)

`welfareScore` for product sales ignores `processingQuality.welfareScore` except for `meat-chicken` (`registry-livestock-sales.ts:1048-1073`), so the same sale that pays 155c with the herd alive pays 150c per head after the herd is processed out. Probe P4.

### F3 (Medium) - species average instead of lot source herd (see stage 3)

`welfareHerds` at `registry-livestock-sales.ts:702-705` vs the already-computed `lineageHerds` at `741-749`.

### F5 (Medium) - `outlet` is read but not expressible (see stage 5)

`registry-livestock-sales.ts:915`; absent from every schema.

### F11 (Medium) - `sell_product` disappears when the last herd is sold, even though livestock product lots remain

`src/farmbench/tools/registry.ts#availableToolsForState` (`1054-1088`) hides the nine `LIVESTOCK_ONLY_TOOLS` (`1041-1051`) without the livestock domain, re-admitting `sell_product` only for `processed_*` inventory, value-added lines or batches (`1058-1061`, `1074-1077`). A lot like `spent-hens`, `eggs` or `milk` is not `processed_*`, so after the final head is removed `sell_product` is rejected as `TOOL_NOT_AVAILABLE` (wire alias `PHASE_NOT_ALLOWED`, `src/farmbench/tools/tool-codes.ts:68`). Probe P5:

```
process_livestock {headCount:60} -> herd gone
sell_product {product:'spent-hens', qty:60} -> PHASE_NOT_ALLOWED (phase morning)
sell_direct {channel:'direct_local', crop:'spent-hens', quantity:60} -> OK
```

A workaround exists because `sell_direct` delegates livestock products to the same handler (`market-channels.ts:1019-1025`), but it is undocumented and the obvious tool is hidden.

**Fix:** extend `hasValueAddedInventory` (`registry.ts:1058-1061`) to also count livestock-product lots (or gate `sell_product` on the union of livestock domain and saleable product inventory).

## Verdict for the stage

**Works.** The sale is engine-priced, caller prices are rejected, and the welfare term settles. The defects are which score is used (F1/F3), one unreachable argument (F5), and a tool-visibility edge (F11).
