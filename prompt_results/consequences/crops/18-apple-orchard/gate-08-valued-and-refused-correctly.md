# Gate 08 — Valued and refused correctly

| Trace field | Value |
|---|---|
| Public tool/action and schema | `harvest_perennial_block` → lot; `sell_perennial_fruit` (`lotId`); `record_block_yield`; `remove_perennial_block`; disposal through `donate`, `process_value_added_batch` and forced-sale channels; `get_inventory`. |
| Registration / availability predicate | `M/A/E`; sale is phase-gated but not state-gated. |
| Handler | `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`; wrapper gates in `market-channels.ts`, `community.ts`, `value-added-processing.ts`. |
| Engine mutation | Lot `grade`, `valueCents`, `fruitSaleBasis`; structure `resaleValueCents`; `consumeInventoryQuantity`. |
| Scheduler / Night caller | `structuresWearNight` reduces structure resale; no nightly lot revaluation for fruit (instant-sale basis). |
| Persisted state | `inventory[].{id,productId,quantity,unit,valueCents,grade,fruitSaleBasis,provisional*}`, `structures[]`, `ledger`. |
| Observation / alert | `get_inventory` shows lot grade/value; `perennialBlockView.removal` publishes salvage, NAV basis and haircut; alerts for `perennial:harvest` when skipped. |
| Recovery action | `sell_perennial_fruit` (cash at book value), paid disposal, removal at current resale. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES = ['sample']`; `isFruitInstantSaleBasis`; `lienSaleGuard`; `bushelOnlyLotBlock`; `FRUIT_INSTANT_SALE_ONLY_CODE`; `QUALITY_REFUSED`; `FRUIT_DISPOSAL_COST_CENTS = 2_500`. |
| Ledger / NAV settlement | Sale: cash / crop_sales; disposal: losses / cash; removal: cash / equipment; NAV inventory at `valueCents` minus `refusedLotNavHaircutCents`, structures at condition-adjusted resale. |
| Source symbols | `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `isFruitInstantSaleBasis`, `removeBlock`, `perennialBlockRemovalPreview`, `lienSaleGuard`, `refusedLotNavHaircutCents` |
| Evidence class | **source-verified** + committed-artifact (`docs/reference/tools/field-work-21.json`) |

## Valuation truth (source-verified)

- **Grade**: `qualityFactor ≥ 0.85 → US No. 1`, `≥ 0.70 → US No. 2`, else `sample`.
  `gradeFactor` 1.0 / 0.85 / 0.65. `unhaircutValueCents = round(quantityLb × 45 × gradeFactor)`.
- **Lot value**: 40 ac age-4 pruned = `733,600 lb` at noise 1.0, value `33,012,000¢`; sample =
  `14,040,000¢` at the clamp.
- **Sale**: `priceCentsPerUnit = round(valueCents / quantity)` must be a positive safe integer
  else `INVALID_SALE`; revenue = `lot.valueCents`; cash debit / `crop_sales` credit once;
  `consumeInventoryQuantity` removes the lot.
- **Refusal**: `sample` → `QUALITY_REFUSED` at every `sell_perennial_fruit` call. The paid exit is
  `disposePerennialFruitLot` (2,500¢ `losses`/`cash`).
- **Same truth in the outlets**: donation/processing/forced-sale all route a refused fruit lot to
  `disposePerennialFruitLot`; `sell_direct`/`sell_spot` cannot price `apple` because it is absent
  from `CROP_IDS`.
- **Removal**: `salvageValueCents = structure.resaleValueCents` (worn basis); `navBasisCents =
  fullResaleValueCents ?? resale`; `removalHaircutCents` disclosed; same-year establishment +
  harvest charge zeroes salvage so establish→harvest→remove cannot refund capital.

## Refusal/valuation defects

1. **C1 (High)**: `processHarvestLot` relabels a refused `sample` apple lot as grade `A`
   (`postharvestProduceGrade` returns the line grade for a lot with no `storageQuality`) and
   raises value by `valuePremiumPct` (18% wash/pack, 22% grader/sizer); the graded lot loses
   `fruitSaleBasis`, and `isFruitInstantSaleBasis(undefined) === true`, so
   `sell_perennial_fruit` settles it. The refusal is erased for one pass's cost.
2. **C10 (Medium)**: a refused `sample` lot is not in `UNSOUND_LOT_GRADES` and carries no
   `refusalReason`, so `refusedLotNavHaircutCents` does not haircut it and it stays at full book
   value in NAV until disposal.
3. **C16 (Medium)**: `donate` and `process_value_added_batch` call `disposePerennialFruitLot` for
   a refused lot *before* `lotSettlementGuard`/`lienSaleStatusForLot`, so a pledged refused lot can
   be destroyed without `SALE_REQUIRES_LIEN_RELEASE` (the forced-sale path checks first).
4. **C12 (Low)**: fruit lots carry no cooler/`flowerQuality`/holding-time seam; `sell` always
   settles book value with no time-based decay. This is disclosed in `FRUIT_INSTANT_SALE_BASIS`
   (`saleBasis: 'instant-sale'`, `holdingWindow: 'none'`).

## Gate verdict

**Partially functional.** Grade → value → sale → cash and refusal → paid disposal are a single
source of truth for the normal path, and removal uses the worn resale basis. The post-harvest
relabel bypass, the par-valued refused lot and the unguarded disposal-on-lien path break the
"valued and refused correctly" contract.
