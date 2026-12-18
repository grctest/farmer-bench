# Gate 8 — Valued and refused correctly

**Verdict: PARTIAL.** Grade and lot value are engine-derived and a refused grade cannot be sold, but
the refusal is not reflected in NAV, the shared lot-safety gate is not consumed by the fruit outlet,
and non-cash outlets bypass the lien.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | `harvest_perennial_block` (fieldId), `sell_perennial_fruit` (lotId), `donate` (product/lotId/quantity), processing and forced-sale batch tools. |
| Registration / availability predicate | As gate 1; donation phase `M/A/E`; processing/forced sale per their entries. |
| Handler | `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot` callers in `community.ts`, `value-added-processing.ts`, `market-channels.ts`. |
| Engine mutation | Lot creation with `grade`, `fruitSaleBasis`, `valueCents`; lot consumption on sale/disposal. |
| Scheduler / Night caller | None for settlement; inventory NAV is read every scoring pass. |
| Persisted state | `InventoryLotState` (grade, valueCents, quantity, fruitSaleBasis), lien markers. |
| Observation / alert | Sale redirect `sell_perennial_fruit`; lot fields visible in inventory reads; refusal code `QUALITY_REFUSED`. |
| Recovery action | Sell sound lot; dispose refused lot at 2,500¢ through an outlet fallback. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES = ['sample']`; `isFruitInstantSaleBasis`; `bushelOnlyLotBlock`; `lienSaleGuard`; `lotConsumptionBlock` (donation only). |
| Ledger / NAV settlement | Sale posts `cash`/`crop_sales` at book value; disposal posts `losses`/`cash` 2,500¢; NAV carries the lot at `valueCents` regardless of saleability. |
| Exact source symbols | `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `FRUIT_REFUSED_GRADES`, `FRUIT_QUALITY_REFUSAL_CODE`, `FRUIT_INSTANT_SALE_BASIS`, `FRUIT_INSTANT_SALE_ONLY_CODE`, `FRUIT_FLOWER_LOT_CODE`, `isFruitInstantSaleBasis`, `lotConsumptionBlock`, `lienSaleGuard`. |
| Evidence class | source-verified. |

## Grade and value ladder (40 ac, age 3, no penalties)

| Quality factor | Grade | Grade factor | Quantity lb | Lot value ¢ |
|---|---|---|---|---|
| 0.917 | US No. 1 | 1.00 | 550,200 | 27,510,000 |
| 0.779 | US No. 2 | 0.85 | 467,400 | 19,864,500 |
| 0.688 | sample | 0.65 | 412,800 | 13,416,000 |

`valueCents = round(quantityLb × 50¢/lb × gradeFactor)`; `sellPerennialFruitLot` settles exactly
`lot.valueCents` (no market quote, no buyer-standing multiplier).

## Refusal and anti-laundering checks

- **Refused grade:** `sample` returns `QUALITY_REFUSED` from `sell_perennial_fruit`. Donation,
  processing and forced sale each route a refused fruit lot to `disposePerennialFruitLot` at 2,500¢,
  so no outlet buys it and no donation earns standing from it.
- **Relabel:** `isFruitInstantSaleBasis` refuses any `fruitSaleBasis.saleBasis` other than
  `instant-sale` with `INSTANT_SALE_ONLY`; the basis is stamped by the harvest authority and no tool
  accepts it from a caller.
- **Unit laundering:** `bushelOnlyLotBlock` refuses ornamental/flower lots at the fruit outlet with
  `FLOWER_BUNCH_ONLY`; the peach lot is pounds and not a flower lot.
- **Lien on the sale outlet:** `lienSaleGuard(state.programsState?.applications, lot.id)` refuses with
  `SALE_REQUIRES_LIEN_RELEASE`.
- **Second sale:** `consumeInventoryQuantity` removes the lot; a retry returns `NO_SUCH_LOT`.

## Gaps

- **P2 (High)** A refused-grade lot is still an inventory asset in NAV at its book value. `collectRawSums`
  sums every `lot.valueCents`; `sellPerennialFruitLot` refuses it; the only exit is a 2,500¢ charge.
  A 13,416,000¢ sample lot therefore adds 13,416,000¢ to holding NAV (and 11,403,600¢ to forced NAV at
  the 0.85 inventory haircut) while its realizable value is negative. The buyer gate and the valuation
  disagree.
- **P6 (Medium)** A pledged lot can be donated or disposed without a lien release: `donate` consumes
  the lot without `lienSaleStatusForLot`, and `disposePerennialFruitLot` never checks a lien.
- **P16 (Medium)** `sellPerennialFruitLot` does not call `lotConsumptionBlock` / `lotGradeHoldQuarantineBlock`,
  so a held, quarantined or residue-failed fruit lot is not refused by this outlet even though the
  shared gate exists and other outlets use it.
- **No cold chain (documented design):** `FRUIT_INSTANT_SALE_BASIS` declares instant sale with no
  holding window or discount; fruit lots carry no `flowerQuality` or cooler seam. Holding a lot warm or
  long cannot change its book-value settlement. This is a disclosed model choice, not a hidden mint.

## Gate-specific findings

- **P2 (High)** refused value still in NAV.
- **P6 (Medium)** lien not shared by donation/disposal.
- **P16 (Medium)** shared safety gate not consumed by the fruit sale.
