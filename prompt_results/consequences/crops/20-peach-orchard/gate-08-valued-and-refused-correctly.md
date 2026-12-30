# Gate 8 — Valued and refused correctly

**Verdict: PARTIAL** (source-verified; runtime not re-probed).

Grade, lot value, lien and refusal share one engine truth for the sale path, and a relabelled or liened lot cannot settle. Three weaknesses remain: a refused `sample` lot still carries full book value in NAV (F3), only `sample` is refused (no buyer-side demand/price refusal, F10), and there is no cold-chain/holding consequence (F9).

## Trace tuple

- **Public tool / action and schema.** `harvest_perennial_block` (creates the lot), `sell_perennial_fruit` (`lotId`, `lot_id`), plus the refusal paths in `donate`, `process_value_added_batch`, `sell_direct` (forced-sale branch).
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`).
- **Handler.** `harvestBlock` → `sellPerennialFruitLot` / `disposePerennialFruitLot`.
- **Engine mutation.** `harvestBlock` stamps grade and `valueCents`; `sellPerennialFruitLot` posts cash and removes the lot; `disposePerennialFruitLot` posts the 2,500¢ loss.
- **Scheduler / Night caller.** None; `advanceStoredCropQuality` returns fruit lots unchanged (no `storageQuality` seam).
- **Persisted state.** `InventoryLotState {id, productId, quantity, unit, valueCents, grade, fruitSaleBasis}`; optionally `provisional*` for strawberry only.
- **Observation / alert.** `get_inventory` shows the lot; grade/holding fields are visible; `sample` is not flagged in NAV but is refused at sale.
- **Recovery action.** Disposal on refusal; no re-grade path.
- **Buyer / disposal gate.** `bushelOnlyLotBlock` → `FLOWER_BUNCH_ONLY`; `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY`; `FRUIT_REFUSED_GRADES` → `QUALITY_REFUSED`; `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE`; `priceCentsPerUnit <= 0` or non-integer → `INVALID_SALE`.
- **Ledger / NAV settlement.** Sale: cash debit / `crop_sales` credit = `lot.valueCents`. Disposal: `losses` debit / `cash` credit = 2,500. NAV: inventory bucket sums `lot.valueCents`; refused-lot haircut consults `lotGradeHoldQuarantineBlock` + `refusalReason`.
- **Exact source symbols.** `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `FRUIT_DISPOSAL_COST_CENTS`, `isFruitInstantSaleBasis`, `bushelOnlyLotBlock`, `lienSaleGuard`, `refusedLotNavHaircutCents`, `lotGradeHoldQuarantineBlock`.
- **Evidence class.** source-verified.

## Valuation flow (graded by `perennialBlockFactor`)

- `quantityLb = round(acres × 15000 × factor × trainingYieldFactor)`.
- `grade = factor ≥ 0.85 ? 'US No. 1' : factor ≥ 0.7 ? 'US No. 2' : 'sample'`.
- `gradeFactor = 1 | 0.85 | 0.65`.
- `unhaircutValueCents = round(quantityLb × 50 × gradeFactor)`.
- `sellPerennialFruitLot` settles `revenueCents = lot.valueCents` (no market quote; fruit ids are outside the spot catalog).
- `priceCentsPerUnit = round(lot.valueCents / lot.quantity)` must be a positive safe integer, else `INVALID_SALE`.

## Refusal paths

| Attempt | Result | Evidence |
|---|---|---|
| Sell a `sample` lot via `sell_perennial_fruit` | `QUALITY_REFUSED` | `FRUIT_REFUSED_GRADES.includes('sample')` |
| Sell a `sample` lot via `donate` | disposal (lot removed, 2,500¢ loss, `outlet: 'donation'`) | `disposeRefusedLotForDonation` |
| Sell a `sample` lot via `process_value_added_batch` | disposal (2,500¢ loss) + `QUALITY_REFUSED` | `disposeRefusedLotForProcessing` |
| Sell a `sample` lot via `sell_direct` / `sell_spot` | not reachable for peach: no channel lists `peach` in `crop_ids` → `VALIDATION_ERROR`; no catalog spot quote → no sale | `market-channels.ts` crop gate; fruit ids are outside the spot catalog |
| Sell a sound peach lot via any non-perennial outlet | refused by the same channel/quote gates; only `sell_perennial_fruit` settles it | `sellPerennialFruitLot` comment |
| Relabel a fruit lot as cooled | `INSTANT_SALE_ONLY` | `isFruitInstantSaleBasis` |
| Sell past a lien | `SALE_REQUIRES_LIEN_RELEASE` | `lienSaleGuard` |
| Present a flower bunch lot | `FLOWER_BUNCH_ONLY` | `bushelOnlyLotBlock` |
| Replay a sold lot | `NO_SUCH_LOT` | `consumeInventoryQuantity` removed it |
| Second harvest in a crop year | `ALREADY_HARVESTED` / `PRECONDITION_FAILED` | field + history + lot guards |

## Valuation / refusal defects

- **F3 — refused lot keeps par in NAV.** `harvestBlock` writes `grade: 'sample'` but no `refusalReason`. `lotGradeHoldQuarantineBlock` (`food-safety.ts:625`) only treats `UNSOUND_LOT_GRADES` (`unsound/spoiled/rotten/rotted/unsafe/rejected/condemned/contaminated/cull`) as unsound; `'sample'` is absent. `refusedLotNavHaircutCents` (`scoring.ts:803`) therefore returns 0, so a lot that can only be disposed at −2,500¢ is carried at its full 0.65-factor book value (e.g. 331,500¢ in gate 3's overload case). Fix: stamp a refusal reason / add `sample` handling for fruit and apply a 100 % write-down.
- **F9 — no cold-chain seam.** `FRUIT_INSTANT_SALE_BASIS` explicitly publishes `saleBasis: 'instant-sale'`, `holdingWindow: 'none'`, `holdingTimeDiscountCents: 0`. Fruit lots carry no `flowerQuality`/cooler link, `advanceStoredCropQuality` skips them, and holding warm/long has no effect. The prompt's "poor storage" class is a documented gap, not a fabricated mechanic.
- **F10 — no buyer-side refusal for sound grades.** `sellPerennialFruitLot` has no channel/buyer demand, buyer standing, capacity or discount beyond the fixed grade factor; every sound peach lot always clears at book. Only `sample` is refused.
- **F7 — disposal lacks a lien guard.** `disposePerennialFruitLot` (`perennial-blocks.ts:1256`) does not call `lienSaleGuard`. `donate` calls `disposeRefusedLotForDonation` before its `lotSettlementGuard`, and `process_value_added_batch` calls disposal without any lien check. A pledged refused lot can therefore be destroyed without a release, while `market-channels.ts`'s refused-lot branch explicitly checks `lienSaleStatusForLot` before disposal (for crops a channel accepts).
- **F4 — advisory history eviction.** Not a refusal path, but `record_block_yield` can change the factor and therefore a later lot's grade (see gate 5).
