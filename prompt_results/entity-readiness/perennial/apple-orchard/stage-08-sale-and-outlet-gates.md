# Stage 8 — Sale and outlet gates

**Result: fully implemented and caller-proof; not reachable for `apple` inside a 365-day run (PA-01).** Evidence class: **source-verified** for implementation; no runtime probe.

Gate summary: Exposed pass · Reachable pass for rejection paths · Executed pass · Effective pass · Observable pass · Settled pass (single posting) · Repeatable pass (lot consumed once).

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `sell_perennial_fruit` (`tools/registry/perennial-blocks.ts:422-440`), order 150.55, `field_work`, `M/A/E`; no declared schema — provider schema generated from `COMMON_TOOL_ARG_KEYS` (includes `lotId`/`lot_id`), aliases `lot_id→lotId` | source-verified | No `priceCents` argument exists |
| Registration / availability | Single entry; phase `M/A/E` | source-verified | — |
| Handler | `stringArgAny(input,'lotId','lot_id')` → `sellPerennialFruitLot(state, lotId, state.clock)` | source-verified | No caller economics reach the engine |
| Engine mutation | `engine/perennial-blocks.ts#sellPerennialFruitLot` (`:1125-1248`) | source-verified | Validates before any ledger/inventory write |
| Scheduler / Night caller | Synchronous; no owner-hour charge for sale | source-verified | — |
| Persisted state / invariants | Inventory lot consumed via `consumeInventoryQuantity`; ledger cash/`crop_sales`; `finance.cashCents` recomputed from ledger | source-verified | — |
| Observation / alert | Return data publishes `priceCentsPerUnit`, `revenueCents`, `grade`, `saleBasis`, `holdingWindow`, `holdingTimeDiscountCents` | source-verified | Book-value basis disclosed |
| Ledger / NAV settlement | One `postLedgerEntry`: debit `cash`, credit `crop_sales`, `revenueCents = lot.valueCents` | source-verified | Single posting; no external quote |
| Exact source symbols | `engine/perennial-blocks.ts#sellPerennialFruitLot`, `#isFruitInstantSaleBasis`, `#FRUIT_REFUSED_GRADES`, `#FRUIT_FLOWER_LOT_CODE`, `#disposePerennialFruitLot`; `engine/lender.ts#lienSaleGuard`, `#lienSaleDecision`; `engine/market-sale-paths.ts#bushelOnlyLotBlock` | source-verified | — |

## Complete trace and all gates

`sellPerennialFruitLot` checks, before mutating anything:

1. `bushelOnlyLotBlock(lot) !== null` → `FRUIT_FLOWER_LOT_CODE` (a flower/ornamental bunch lot cannot settle as orchard fruit; shared canonical gate with grain paths).
2. Lot missing, `!isPerennialCropId(productId)`, or `quantity <= 0` → `NO_SUCH_LOT`.
3. `!isFruitInstantSaleBasis(lot)` → `INSTANT_SALE_ONLY`: the harvest-stamped `saleBasis: 'instant-sale'` cannot be relabelled as a cooled lot to reach book-value settlement. Unstamped legacy lots stay on the documented basis.
4. `FRUIT_REFUSED_GRADES.includes(lot.grade)` (i.e. `sample`) → `QUALITY_REFUSED`: no cash at this or any other outlet; only paid disposal clears it.
5. `lienSaleGuard(state.programsState?.applications ?? [], lot.id).allowed === false` → `SALE_REQUIRES_LIEN_RELEASE` (enabling tool `pay_off_lien`/`release_lien` comes from `lender.ts#lienSaleDecision`).
6. `priceCentsPerUnit = round(lot.valueCents / lot.quantity)` must be a positive safe integer, and `revenueCents = lot.valueCents` a positive safe integer → `INVALID_SALE` otherwise. **There is no external quote and no caller price argument**; fruit ids are deliberately outside the spot catalog (apple is absent from `CROP_IDS`).
7. Posts one `cash` debit / `crop_sales` credit and consumes the full lot quantity. A repeat call sees quantity 0 → `NO_SUCH_LOT`, so cash cannot be posted twice.

Other outlets: the refusal/disposal helpers in `tools/registry/community.ts#disposeRefusedLotForDonation`, `tools/registry/value-added-processing.ts` and `tools/registry/market-channels.ts#disposeRefusedLotForForcedSale` route refused perennial lots through `disposePerennialFruitLot` (flat 2,500¢ cost, no revenue), and the forced-sale path applies `lienSaleStatusForLot` before disposal (`market-channels.ts:715`). Sound fruit lots have no catalog price, so no spot/direct/elevator path can mint cash from them. No bypass sale exists in source.

## Apple reachability

`harvestBlock` cannot mint an apple lot before year index 3 (PA-01), so every apple sale path in this stage is unreachable in a scored run. When reached (e.g. strawberry in-horizon, or a hypothetical multi-year attempt), all gates above apply.

## Failure / recovery

`QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `INSTANT_SALE_ONLY`, `FRUIT_FLOWER_LOT_CODE`, `NO_SUCH_LOT`, `INVALID_SALE` are specific codes with no state mutation; recovery is disposal, lien release, or correcting the lot reference.
