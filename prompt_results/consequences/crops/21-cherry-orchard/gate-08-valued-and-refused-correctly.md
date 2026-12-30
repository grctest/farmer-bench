# Gate 8 — Valued and refused correctly

Verdict: **Partially functional (source-verified; runtime not re-probed)**. Grade, lot value, sale book value, refusal, paid disposal and lien gates all consume the same state-derived truth; no caller label upgrades a lot and the only buyer for fruit is the book-value outlet. Findings: a `sample`-grade lot retains 65% book value in NAV despite being refused everywhere (F2); there is no cold-chain seam (F6); direct disposal lacks a lien guard (F7).

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | `harvest_perennial_block`, `sell_perennial_fruit`, outlet tools (`donate`/process/forced sale), `remove_perennial_block`. |
| Registration/availability | All admitted; `sell_perennial_fruit` in M/A/E; no availability predicate. |
| Handler | `harvestBlock` (grade/value), `sellPerennialFruitLot` (refusal/lien/settlement), `disposePerennialFruitLot` (paid disposal), `removeBlock` (salvage/lien). |
| Engine mutation | Inventory lot creation/consumption, ledger cash/crop_sales/losses, block/structure removal. |
| Scheduler/Night caller | None; settlement is synchronous. |
| Persisted state | `lot.grade`, `lot.valueCents`, `lot.fruitSaleBasis`, lot quantity, lien application markers, field history. |
| Observation/alert | `get_inventory`/`get_nav_breakdown` reflect lot value; alerts name removal; `FRUIT_REFUSED_GRADES` refusal code in result data. |
| Recovery action | Paid disposal (2,500¢) or lien payoff/release; no grade upgrade path. |
| Buyer/disposal gate | Grade refusal, instant-sale basis assertion, lien guard, unpriced/unsupported outlets; forced-sale/disposal routes. |
| Ledger/NAV settlement | `cash/crop_sales` on sale; `losses/cash` on disposal; inventory value carried into NAV (gap F2). |
| Exact source symbols | `FRUIT_REFUSED_GRADES`, `FRUIT_QUALITY_REFUSAL_CODE`, `FRUIT_INSTANT_SALE_BASIS`, `isFruitInstantSaleBasis`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `FRUIT_DISPOSAL_COST_CENTS`, `lotGradeHoldQuarantineBlock`, `refusedLotNavHaircutCents`. |
| Evidence class | source-verified. |

## Valuation chain (source-verified)

1. `perennialBlockFactor` → `qualityFactor` (0.6–1.2).
2. `grade = qualityFactor >= 0.85 ? 'US No. 1' : >= 0.70 ? 'US No. 2' : 'sample'` (`perennial-blocks.ts:1014-1020`).
3. `gradeFactor = 1 / 0.85 / 0.65`; `unhaircutValueCents = round(quantityLb × 90 × gradeFactor)`; cherry is not provisional, so `valueCents = unhaircutValueCents` (`:1021-1046`).
4. `harvestBlock` appends the lot with `fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS` (`{saleBasis:'instant-sale', holdingWindow:'none', holdingTimeDiscountCents:0}`).
5. `sellPerennialFruitLot`:
   - refuses a flower (bunch) lot with `FRUIT_FLOWER_LOT_CODE`;
   - requires `isPerennialCropId(lot.productId)`, positive quantity (`NO_SUCH_LOT`);
   - refuses a relabelled basis with `FRUIT_INSTANT_SALE_ONLY_CODE` (`:1146`);
   - refuses `FRUIT_REFUSED_GRADES` = `['sample']` with `FRUIT_QUALITY_REFUSAL_CODE` (`:1150-1152`);
   - refuses a pledged lot with `SALE_REQUIRES_LIEN_RELEASE` (`:1162-1166`);
   - requires a positive safe-integer `priceCentsPerUnit` and `revenueCents` (`INVALID_SALE`);
   - settles `revenueCents = lot.valueCents`, debits `cash`, credits `crop_sales`, consumes inventory (`:1181-1238`).
6. Disposal: `disposePerennialFruitLot` charges `FRUIT_DISPOSAL_COST_CENTS = 2_500`, debits `losses`, credits `cash`, and consumes the lot; a second call returns `NO_SUCH_LOT` (`:1256-1322`).

## Anti-laundering and refusal attempts

| Attempt | Result | Evidence |
|---|---|---|
| Caller price/grade on `sell_perennial_fruit` | Tool has no price/grade inputs; settlement uses the stored `lot.valueCents` and `lot.grade` only. | `registry/perennial-blocks.ts:452-469` |
| Relabel `fruitSaleBasis` to a cooled basis | `isFruitInstantSaleBasis` rejects with `FRUIT_INSTANT_SALE_ONLY_CODE`; unstamped legacy lots are treated as instant-sale. | `perennial-blocks.ts:307-327,1146-1148` |
| Sell a `sample` lot via `sell_perennial_fruit` | `QUALITY_REFUSED`; state unchanged. | `perennial-blocks.ts:1150-1152` |
| Sell a `sample` lot via donation, processing, or forced sale | The outlet routes to `disposePerennialFruitLot` and posts the 2,500¢ disposal instead of paying cash. | `tools/registry/community.ts:231-258`, `value-added-processing.ts:44-76`, `market-channels.ts:225-258` |
| Sell a `sample` lot via `sell_spot` | Cherry is not a catalog crop; the spot handler finds `marketPrice = 0` and no catalog base price and returns `INVALID_SALE` ("no current spot quote is available") before pricing; no cash posting. | `tools/registry/markets-tool-sell-spot.ts:266-281`; `engine/markets.ts:860-918` |
| Sell via `sell_direct` | No channel lists `cherry` and no channel uses `'*'`; `VALIDATION_ERROR` before any pricing. | `tools/registry/market-channels.ts:556-578`; `catalog/data/markets/markets.json` |
| Sell via `sell_product` | A fruit inventory lot triggers the crop-sale redirect (`VALIDATION_ERROR`), not a livestock sale. | `tools/registry/markets.ts:1425-1448` |
| Sale/removal past a lien | `SALE_REQUIRES_LIEN_RELEASE` from `lienSaleGuard`; structure removal likewise refused, names `pay_off_lien`. | `perennial-blocks.ts:1162-1167,1365-1378`; `lender.ts:912-938` |
| Second harvest / sale / disposal / removal | `ALREADY_HARVESTED` / `NO_SUCH_LOT` / `NO_SUCH_LOT` / `NO_PERENNIAL_BLOCK`; no ledger posting. | — |
| Caller tries to re-establish same year after harvest/removal | `PRECONDITION_FAILED` from field-level year guards. | `perennial-blocks.ts:419-424` |
| Advisory yield inflation | `record_block_yield` is advisory-only and never enters the biennial mean; its score is bounded `0..1`; duplicates refused. | `perennial-blocks.ts:647-693`; `registry/perennial-blocks.ts:471-533` |

## Gaps

1. **F2 — NAV overstatement on refused fruit.** `FRUIT_REFUSED_GRADES` contains `sample`, but `lotGradeHoldQuarantineBlock` (`food-safety.ts:625`) only treats `UNSOUND_LOT_GRADES` / `refusalReason` / holds as refused; `harvestBlock` stamps neither, and `sellPerennialFruitLot`'s refusal does not mutate state. `refusedLotNavHaircutCents` (`scoring.ts:803`) therefore leaves the `sample` lot's `valueCents` (65% of price × quantity) intact in both NAV bases, even though no outlet can price it and its only exit is a 2,500¢ charge.
2. **F6 — No cold chain / holding seam.** `FRUIT_INSTANT_SALE_BASIS` declares `holdingWindow:'none'` and `holdingTimeDiscountCents:0`; the inventory lot carries no `flowerQuality`/cooler record, and `sellPerennialFruitLot` has no storage/cooler gate (the flower cooler gates only apply to flower lots in `sell_direct`/`sell_spot`). Holding a fruit lot warm or long does not degrade it, and no buyer refuses a lot for poor storage. This is a missing seam, not a live mechanic.
3. **F7 — Disposal ignores liens.** `disposePerennialFruitLot` does not call `lienSaleGuard`; the donation and processing outlets call `disposeRefusedLotForDonation` / `disposeRefusedLotForProcessing` without a lien check (forced sale does check). A pledged refused lot can be destroyed without a release, though no cash is minted.

## Gate verdict

**Partially functional.** Valuation and sale are engine-authoritative, relabelling and weak outlets cannot launder a grade, and lien guards cover the cash outlets and removal. The refused-sample NAV carry, missing cold chain and missing disposal lien guard are real defects (F2/F6/F7).
