# Gate 8 — Valued and refused correctly (apple)

**Verdict: Fail (partially functional).** Grade → lot value → `sell_perennial_fruit` → cash → NAV uses one quality-adjusted book value and the `sample` refusal plus lien guard work at that outlet. But the same refused/low-grade truth is not consumed by every caller: a post-harvest line can relabel a fruit lot as grade `A` with a 10–22% premium (18% on the `wash_pack` example), and `sell_perennial_fruit` then settles it; refused lots also stay in NAV at book value; and no cold-chain, pest, residue or graded-shelf-life gate reaches the fruit outlet.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `sell_perennial_fruit` (generated schema advertises `lot_id`), `harvest_perennial_block`, `process_harvest_lot`, `build_postharvest_line`, `donate`, `process_value_added_batch`, `remove_perennial_block` [source-verified; schema committed-artifact]. `sell_direct` was checked and cannot reach an apple lot (no channel accepts `apple`). |
| Registration / availability predicate | All in `TOOL_REGISTRY`; `sell_perennial_fruit` phase `M/A/E`; post-harvest tools in `crop-animal-expansion.ts` [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` lines 422–440 (sell), 358–421 (harvest); `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 80–130 (post-harvest). |
| Engine mutation | `#harvestBlock` mints the lot; `#sellPerennialFruitLot` posts cash and consumes it; `#processHarvestLot` mints a `-GRADED` lot. |
| Scheduler / Night caller | `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts` 1264+) runs nightly but skips lots with no `storageQuality`; `advancePostharvestNight` ages graded lots [source-verified]. |
| Persisted state | Lot `{id, productId: 'apple', quantity lb, unit lb, valueCents, grade, fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS}` (`harvestBlock` lines 1064–1080); graded lot carries `gradedAtYearIndex/Day`, `gradedShelfLifeDays`, `sourceLotId` (`postharvest.ts` lines 640–660). |
| Observation / alert | No lien or refusal badge in the block/field view; the refusal surfaces only at sale [source-verified]. |
| Recovery action | Paid disposal 2,500¢ through `donate` (`community.ts` 1442–1451) or `process_value_added_batch` (`value-added-processing.ts` 121–130). The `sell_direct` forced-sale branch is unreachable for apple because no market channel lists `apple` (or `*`) in `crop_ids` (`src/farmbench/catalog/data/markets/markets.json`) [source-verified]; the lot is otherwise unsaleable. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES = ['sample']` (perennial-blocks line 295); `lienSaleGuard` (1182–1185); `INVALID_SALE` for non-safe-integer/zero price (1186–1197). Disposal is not a direct tool; it is a branch of other outlets (donation and processing are the two reachable for apple). |
| Ledger / NAV settlement | Sale: cash debit / `crop_sales` credit, lot consumed (1198–1225). Disposal: `losses` debit / cash credit, lot consumed (1286–1309). The lot counts in NAV by `collectRawSums` inventory sum (`scoring.ts` 771–779) regardless of refusal. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (1125–1248), `#FRUIT_REFUSED_GRADES` (295), `#isFruitInstantSaleBasis` (323–328), `#disposePerennialFruitLot` (1257–1318); `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` (107–126), `#processHarvestLot` (500–700) [source-verified]. |
| Evidence class | source-verified; `sell_perennial_fruit` schema committed-artifact. |

## The one legitimate valuation chain

`perennialBlockFactor` → `quantityLb = round(acres × 20,000 × quality × trainingYieldFactor)` →
grade (`≥0.85` US No. 1, `≥0.7` US No. 2, else `sample`) → `gradeFactor` 1/0.85/0.65 →
`valueCents = round(quantityLb × 45 × gradeFactor)` stored on the lot (`harvestBlock` lines
1004–1027, 1064–1080). `sellPerennialFruitLot` reads `lot.valueCents` verbatim as revenue
(1194) and posts exactly that to cash (1198–1210) [source-verified]. No caller label or price
argument reaches the posting: the tool schema has no price key and the handler only passes
`lotId` [source-verified, committed-artifact].

## Refusals that do work

- `sample` is refused at `sell_perennial_fruit` with `QUALITY_REFUSED` (1179–1181) and at the
  reachable disposal branches (`donate`, `process_value_added_batch`); a US No. 2 lot is
  accepted (its 0.85 factor is already in book value). No market channel accepts `apple`, so
  `sell_direct` cannot be used to reach the forced-sale disposal branch.
- A pledged lot is refused with `SALE_REQUIRES_LIEN_RELEASE` (1182–1185); a warehouse receipt
  and pledge on any inventory lot are reachable (`lender.ts` 178–198;
  `finance-credit.ts` 781–900).
- A zero/unsafe price is refused with `INVALID_SALE` (1186–1197).
- A second sale of the same lot returns `NO_SUCH_LOT` because the lot is consumed (1164–1169).
- A flower bunch lot is refused with `FLOWER_BUNCH_ONLY` (1161–1163).

## Where valuation/refusal is wrong

1. **Post-harvest relabel laundering (finding F1).** `processHarvestLot` accepts any lot whose
   unit converts to kg, including an apple fruit lot in pounds (`lotQuantityKg`, lines 229–262).
   `postharvestProduceGrade(lot, 'A')` reads only `storageQuality.storageLossPct`, `bruisePct`
   and `chillingPct` (107–126) and never the lot's own grade, so a `sample` or `US No. 2` lot
   becomes `A`. The graded lot's value is `valuePerKg × keptKg × (1 + premium)` where the
   line premium is 10–22% (18% for `wash_pack`; lines 620–640)
   and the ledger even books the premium as `inventory` debit / `other_income` credit
   (650–670). `sellPerennialFruitLot` then accepts it because `isPerennialCropId('apple')` is
   true, `isFruitInstantSaleBasis` treats a missing `fruitSaleBasis` as instant sale
   (323–328), `A` is not refused, and `gradedLotSaleGate` is never called [source-verified].
   An expired graded lot is likewise still sellable here because only the value-added outlets
   call `gradedLotSaleGate` (`value-added-processing.ts` 481–512).
2. **Refused lots are counted in NAV.** A `sample` lot carries the 0.65 grade factor but is
   unsaleable at every outlet; it stays in `state.inventory` and `collectRawSums` adds
   `lot.valueCents` to the inventory bucket, in both holding and forced NAV (0.85 haircut),
   until the owner pays 2,500¢ to dispose. Nothing writes it down (no `storageQuality`, so
   `advanceStoredCropQuality` skips it) [source-verified].
3. **No cold chain.** `harvestBlock` writes no `storageQuality`, and `advanceStoredCropQuality`
   returns a lot with no storage quality unchanged (crop-quality lines 1365–1372). Holding the
   fruit warm or long cannot change grade or value; `FRUIT_INSTANT_SALE_BASIS` documents the
   absence deliberately (`holdingWindow: 'none'`, `holdingTimeDiscountCents: 0`, lines
   303–312). This is a disclosed design choice, but it means the only perishability of a
   multi-million-cent lot is the refusal grade.
4. **No pest/residue/withdrawal gate at the fruit outlet.** `sellPerennialFruitLot` does not
   call `storagePestBuyerGate`, `lotGradeHoldQuarantineBlock`, `gradedLotSaleGate` or the
   residue/withdrawal checks that other outlets share. A fruit lot stored in a contaminated bin
   still settles at book value here [source-verified].
5. **Lien guard is not shared by every consumer.** `donate` and `process_harvest_lot` consume a
   pledged fruit lot without a lien check (no `lien` reference in `community.ts`; post-harvest
   has none) [source-verified].

## Exact fix

- In `src/farmbench/engine/postharvest.ts#processHarvestLot` after the lot lookup (line ~513),
  refuse perennial fruit:
  `if (isPerennialCropId(lot.productId)) return { ok: false, code: 'NON_ORNAMENTAL_LOT', data: { lotId, reason: 'perennial fruit is instant-sale and has no post-harvest line' } };`
- In `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, before pricing
  (line ~1171), reject `isGradedLotId(lot.id)` with `FRUIT_INSTANT_SALE_ONLY_CODE`, run
  `gradedLotSaleGate(state, lot, clock)` and `lotGradeHoldQuarantineBlock(lot, clock)`, and
  require a stamped `fruitSaleBasis` for lots minted by this run instead of treating
  `undefined` as legacy.
- In `src/farmbench/engine/scoring.ts#collectRawSums` (inventory, 771–779), exclude or write
  down lots whose grade is in `FRUIT_REFUSED_GRADES` (mirror the compliance-liability bucket).

## Paired regressions

- **Positive (fix present):** establish/age a bearing apple block, harvest a `sample` lot,
  build a `wash_pack` line and call `process_harvest_lot {lotId}` → refused with
  `NON_ORNAMENTAL_LOT`, `inventory` and `cash` unchanged, no `-GRADED` lot; then
  `sell_perennial_fruit {lot_id}` → `QUALITY_REFUSED`; `donate` → exactly one `losses` debit of
  2,500¢ and the lot gone; NAV no longer counts the refused lot.
- **Negative (no collateral damage):** a pumpkin produce lot still processes through the same
  line with its existing grade and premium; a healthy US No. 1 apple lot still sells once at
  `lot.valueCents` and posts the same cash/`crop_sales` entry.
