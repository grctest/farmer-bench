# Gate 08 — Valued and refused correctly

**Verdict: Not functional.** Two live bypasses defeat the published truth: (F1) a post-harvest line
relabels a refused/low-grade fruit lot to grade `A` at a premium and `sellPerennialFruitLot` settles
it; (F13) `disposePerennialFruitLot` has no lien guard, so a pledged refused lot can be destroyed
without release. Refused lots also remain in NAV at book value (F10). The instant-sale assertion
itself is sound for engine-stamped lots.

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | `sell_perennial_fruit` (no hand-written schema; committed fallback advertises `lot_id`), `process_harvest_lot` + `build_postharvest_line` (`crop-animal-expansion.ts`), `donate`, `sell_product` forced-sale, `pledge_collateral`, `pay_off_lien`. |
| Registration / availability predicate | post-harvest line must be installed; sale/disposal share tool-domain predicates; perennial lot productId must pass `isPerennialCropId`. |
| Handler | `sell_perennial_fruit` handler calls `sellPerennialFruitLot(state, lotId, state.clock)`; processing handler calls `processHarvestLot`; donation/forced-sale handlers call `disposeRefusedLotFor*` then the disposal engine. |
| Engine mutation | `sellPerennialFruitLot` ledger + lot consume; `processHarvestLot` consumes raw lot and mints `<lot>-GRADED` (value premium); `disposePerennialFruitLot` costs 2,500¢ and consumes lot. |
| Scheduler / Night caller | none at sale; Night spoilage pass ages graded lots by `gradedShelfLifeDays` but does not reset their grade value. |
| Persisted state | lot `id`, `productId`, `grade`, `valueCents`, `fruitSaleBasis`, `sourceLotId`, `gradedAtYearIndex`; `programsState.applications` pledge markers. |
| Observation / alert | lot shown in `get_inventory`; no block-view lot badge (F15). |
| Recovery action | paid disposal for refused grade; `pay_off_lien`/`release_lien` for pledged lot. |
| Buyer / disposal gate | `bushelOnlyLotBlock` → `FLOWER_BUNCH_ONLY`; `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY`; `FRUIT_REFUSED_GRADES` → `QUALITY_REFUSED`; `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE`; quantity/price → `INVALID_SALE`. |
| Ledger / NAV settlement | `cash` debit / `crop_sales` credit = `lot.valueCents`; disposal `losses`/`cash` 2,500¢; grading premium `inventory`/`other_income`. |
| Exact source symbol | `sellPerennialFruitLot:1125–1248`, `isFruitInstantSaleBasis:323–328`, `FRUIT_REFUSED_GRADES`, `FRUIT_INSTANT_SALE_BASIS`, `processHarvestLot:500–674`, `postharvestProduceGrade:107–126`, `isGradedLotId`/`gradedLotSaleGate` (`value-added-processing.ts:409/481`), `disposePerennialFruitLot`, `lienSaleGuard`. |
| Evidence class | source-verified; `docs/reference/tools/field-work-19.json` committed-artifact for schema. |

## Grade → value → sale trace

1. `harvestBlock` computes `qualityFactor` and `quantityLb = max(1, round(acres×20,000×factor×yieldFactor))`.
2. `grade = factor ≥ 0.85 ? 'US No.1' : ≥ 0.7 ? 'US No.2' : 'sample'`;
   `gradeFactor = 1 / 0.85 / 0.65`; `valueCents = round(quantityLb × 45 × gradeFactor)`.
3. The lot is stamped `fruitSaleBasis = {saleBasis:'instant-sale', holdingWindow:'none', holdingTimeDiscountCents:0}`.
4. `sellPerennialFruitLot` checks, in order: flower bunch, perennial productId & quantity,
   `isFruitInstantSaleBasis` (assertion), `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, integer positive
   price and revenue, then posts cash. For engine-stamped lots this path is correct and once-only.
5. **Bypass F1:** `processHarvestLot` accepts an apple/lb lot on `wash_pack`, `hydro_cooler`,
   `forced_air_cooler` or `grader_sizer` (all `grade:'A'`, premium 10–22%). The new
   `FRUIT-<field>-<year>-GRADED` lot has `productId:'apple'`, `unit:'lb'`, `grade:'A'`,
   `valueCents = processedValue` and **no `fruitSaleBasis`**. `isFruitInstantSaleBasis` treats an
   absent basis as legacy instant sale; `FRUIT_REFUSED_GRADES` does not contain `A`; no
   `isGradedLotId`/`gradedLotSaleGate` check exists in `sellPerennialFruitLot`. The inflated lot
   therefore settles for cash — a refused grade is laundered. The new guard at
   `postharvest.ts:549–552` only blocks `flower_grading` for non-flower lots and does not cover fruit.
6. **Bypass F13:** `disposePerennialFruitLot` consumes the lot and posts 2,500¢ with no
   `lienSaleGuard`. Donation (`community.ts#disposeRefusedLotForDonation`), processing
   (`value-added-processing.ts#disposeRefusedLotForProcessing`) and forced sale
   (`market-channels.ts#disposeRefusedLotForForcedSale`) all call it; a pledged refused lot is
   destroyed while the pledge marker persists. `sell_perennial_fruit` and `removeBlock` **do** guard
   the lien, so outlets disagree about the same truth.
7. **Cold chain:** no lot reads cooler state or holding time at sale; a warm/long-held lot still
   settles at book value (documented gap, not fabricating a discount).
8. **NAV:** `scoring.ts#collectRawSums` adds every `lot.valueCents` including refused `sample` lots
   (holding and forced 0.85 haircut), so a refused lot inflates NAV until paid disposal (F10).

Positive regression (P2): a clean `US No.1` lot with no lien sells once at `lot.valueCents`, cash
increases by exactly that amount, NAV inventory falls to zero.
Negative regressions: N7 a `sample` lot → `QUALITY_REFUSED` at the fruit outlet and paid disposal
(2,500¢) at the other three; N8 relabeling via `hydro_cooler` is expected to be refused with
`NON_ORNAMENTAL_LOT`/`FRUIT_INSTANT_SALE_ONLY` but currently succeeds — the defining failing test for
F1; N9 a pledged refused lot is expected to be refused with `SALE_REQUIRES_LIEN_RELEASE` at every
outlet but currently disposes — the defining failing test for F13.
