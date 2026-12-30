# Gate 8 — Valued and refused correctly

**Verdict: Partial.** Sale, refusal and disposal use one grade truth and anti-laundering guards hold; but a refused `sample` lot is still carried at book value in NAV, and the lien guard is missing on the refused-lot disposal paths. Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | `harvest_perennial_block`, `sell_perennial_fruit {lotId}`, `dispose_perennial_fruit_lot`-equivalent via `disposePerennialFruitLot` (reached from `sell_direct` forced sale, `donate`, `process_*` on refused lots), `remove_perennial_block`, `sell_structure` |
| Registration / availability predicate | `M/A/E`; sale has no schema and reads `lotId`/`lot_id`; `sell_perennial_fruit` requires a fruit lot whose `productId` is a perennial id |
| Handler | `sellPerennialFruitLot` (1124), `disposePerennialFruitLot` (1256), `disposeRefusedLotForForcedSale` (`market-channels.ts:230`), `disposeRefusedLotForDonation` (`community.ts:231`), `disposeRefusedLotForProcessing` (`value-added-processing.ts:41`) |
| Engine mutation | lot `{quantity, unit:'lb', valueCents, grade, fruitSaleBasis}` created at harvest; `consumeInventoryQuantity` (`storage-logistics.ts:1036`) removes on sale/disposal |
| Scheduler / Night caller | none (instant-sale basis: no holding-time decay; `FRUIT_INSTANT_SALE_BASIS`) |
| Persisted state | lot grade/value; inventory; ledger; lien markers in `state.programsState.applications` |
| Observation / alert | refusal codes returned by the tool; `QUALITY_REFUSED`; `disposal: true, outlet` in disposal results |
| Recovery action | `disposePerennialFruitLot` at 2,500¢; sale only for non-refused grades |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES = ['sample']`; `isFruitInstantSaleBasis`; `lienSaleGuard`; `bushelOnlyLotBlock` |
| Ledger / NAV settlement | sell: cash / `crop_sales`; dispose: `losses` / cash; NAV inventory adds `lot.valueCents` then the 85% inventory haircut (`scoring.ts:847-855`) |
| Evidence | source-verified |

## Valuation chain

1. `harvestBlock` computes `qualityFactor = perennialBlockFactor(field, clock, seed)` and `quantityLb = max(1, round(acres × 8,000 × qualityFactor × trainingYieldFactor))`.
2. Grade thresholds: `factor >= 0.85` → `US No. 1` (gradeFactor 1); `>= 0.7` → `US No. 2` (0.85); else `sample` (0.65).
3. `unhaircutValueCents = round(quantityLb × 80 × gradeFactor)`; the lot is `{ id: 'FRUIT-<fieldId>-<year>', productId: 'grape', quantity, unit: 'lb', valueCents, grade, fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS }`. Only `strawberry` gets the provisional haircut; `grape` does not.
4. `sellPerennialFruitLot` sets `priceCentsPerUnit = round(valueCents / quantity)` and `revenueCents = lot.valueCents` (no spot quote exists for a non-catalog id), posting cash debit / `crop_sales` credit and consuming the lot.
5. `removeBlock` values the capital exit at `structure.resaleValueCents` (current condition-scaled resale), not at the undepreciated establishment cost, and charges `sameYearRemovalChargeCents` when a same-year harvest was taken.

## Refusal and anti-laundering checks

| Attempt | Result | Evidence |
|---|---|---|
| `sell_perennial_fruit` on a `sample` lot | `QUALITY_REFUSED` (`FRUIT_QUALITY_REFUSAL_CODE`) — no cash | `perennial-blocks.ts:1179-1181` |
| Relabel the lot's `saleBasis` to cooled | `InstantSaleBasis` guard returns `FRUIT_INSTANT_SALE_ONLY_CODE` | `perennial-blocks.ts:1170-1173` |
| Sell/donate a bunch lot as fruit | `FRUIT_FLOWER_LOT_CODE` via `bushelOnlyLotBlock` | `perennial-blocks.ts:1153-1155` |
| Settle a liened fruit lot | `SALE_REQUIRES_LIEN_RELEASE`; `lienSaleGuard` on `lot.id` | `perennial-blocks.ts:1182-1185` |
| Sell a `grape` lot via `sell_direct`/channel | REJECTED — no channel lists `grape` (no wildcard); `channel.crop_ids.includes(crop)` gate | `market-channels.ts:577-593`, `markets.json` |
| Process a `grape` lot into a finished good | REJECTED — recipes accept only `milk`/`produce`/`meat`/`flower` | `value-added-processing.ts:71-208` |
| Donate a refused lot for standing | No standing: routed to paid disposal (2,500¢), returns `OK`/`disposal: true`; a sound lot is donated once for +8 standing (NAV-neutralised) | `community.ts:231-262,1510-1520` |
| Force-sale a refused lot | No price: routed to paid disposal (2,500¢); lien-checked before disposal | `market-channels.ts:230-262,735-760` |
| Sell the block structure through `sell_structure` | REJECTED — `inUse` because a block holds the structure; enabling `remove_perennial_block` | `structures.ts:56-70` |
| `plant_field` with `cropId: 'grape'` | REJECTED — `findCropDefinition` requires `CROP_IDS`, and a block field is `BLOCK_FIELD_OCCUPIED` | `catalog/crops.ts:236-243`, `field-work.ts:275-287` |
| Remove at undepreciated cost | Salvage is `structure.resaleValueCents`; a same-year harvest zeroes it (`sameYearRemovalChargeCents = carriedSalvage`) | `perennial-blocks.ts:1370-1389` |

## Defects

1. **Refused `sample` lots carry full book value in NAV (F1, High).** `refusedLotNavHaircutCents` (`scoring.ts:803`) consults `lotGradeHoldQuarantineBlock` (`food-safety.ts:625`), whose `UNSOUND_LOT_GRADES` (`:561`) does **not** include `sample`, and `harvestBlock` stamps no `refusalReason`. A refused lot therefore sits at `0.85 × valueCents` in inventory NAV (e.g. 2,753,920¢ → 2,340,832¢) although the only exit is a 2,500¢ disposal. The refusal truth is inconsistent between the outlet and the scoring mark.
2. **Lien guard missing on the refused-lot disposal paths (F9).** `disposePerennialFruitLot` has no `lienSaleGuard`; the donation and processing handlers dispose refused lots *before* any `lotSettlementGuard` (`community.ts:1470` disposes before the guard at `:1512`; same shape in `value-added-processing.ts`). A pledged refused lot can be destroyed without a release. (The forced-sale path does check the lien first.)
3. **No buyer refusal other than grade.** There is no non-grade buyer refusal, no cold-chain/cooler seam (`FRUIT_INSTANT_SALE_BASIS` explicitly disclaims any holding discount), and no downstream discount outlet for US No. 2. These are documented design gaps, not hidden mechanics.

## Gate verdict

- Valued and refused correctly: **Partial** — the single grade→value→refusal chain is correct at the outlet, but a refused lot is mis-valued in NAV and the refused-lot disposal path skips the lien guard.

