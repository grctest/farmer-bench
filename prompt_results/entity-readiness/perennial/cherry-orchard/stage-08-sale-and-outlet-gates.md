# Stage 08 — Sale and outlet gates

**Stage verdict:** complete for the primary sale; one Low side-door note (CH-15).
Source-verified; runtime not probed.

## Primary outlet

`sell_perennial_fruit` (`perennialBlockToolEntries`, order 150.55, domain
`field_work`, phase `M/A/E`) → `sellPerennialFruitLot(state, lotId, clock)`.

`sellPerennialFruitLot`:

1. Rejects a flower bunch lot with `FRUIT_FLOWER_LOT_CODE` via
   `bushelOnlyLotBlock`.
2. `NO_SUCH_LOT` when the lot is missing, not a perennial crop id, or has
   quantity ≤ 0.
3. `INSTANT_SALE_ONLY` when `isFruitInstantSaleBasis` sees a foreign
   `fruitSaleBasis.saleBasis` (engineering-owned at harvest).
4. `QUALITY_REFUSED` for a `sample` grade (`FRUIT_REFUSED_GRADES`).
5. `SALE_REQUIRES_LIEN_RELEASE` when `lienSaleGuard` blocks the lot id.
6. `priceCentsPerUnit = round(lot.valueCents / lot.quantity)` — **no external
   quote and no caller price**; rejects non-positive/non-safe integers.
7. Posts one `cash` debit / `crop_sales` credit of `lot.valueCents` and consumes
   the lot via `consumeInventoryQuantity`.
8. Replay: the lot is gone, so a second sale returns `NO_SUCH_LOT` and posts
   nothing.

## Other outlets cannot reach a cherry lot

| Outlet | Gate | Result for a cherry lot |
|---|---|---|
| `sell_spot` | `sellSpotLot` → `spotQuoteForLot` → `marketPrice(market,'cherry')` = 0 → `UNPRICED_CROP` | rejected before settlement |
| `sell_direct` | channel `crop_ids` contain no `cherry` (markets.json) → `VALIDATION_ERROR` | rejected |
| `process_value_added_batch` | canning/freezing `inputAliases` exclude `cherry` → `UNKNOWN_PRODUCT` | rejected |
| `donate` | refused `sample` fruit routed to paid `disposePerennialFruitLot`; otherwise `lotSettlementGuard` (food safety, graded, byproduct, lien) | no free donation of refused fruit; refused-disposal branch runs before the lien guard (CH-15) |
| `disposePerennialFruitLot` | direct lot lookup + costed `losses` posting | reaches refused lots via donate/forced-sale; no `lienSaleGuard` inside (CH-15) |

Because cherry is not in the annual crop catalog and has no market channel or
processing alias, the fruit lot has exactly one cash outlet
(`sell_perennial_fruit`).

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Sale tool | `sell_perennial_fruit` | order 150.55, `M/A/E`; reads `lotId`/`lot_id` | source-verified |
| Price authority | `sellPerennialFruitLot` | `round(lot.valueCents / lot.quantity)`; no quote | source-verified |
| Grade gate | `FRUIT_REFUSED_GRADES` | `sample` → `QUALITY_REFUSED` | source-verified |
| Lien gate | `lienSaleGuard` | lot-id pledge → `SALE_REQUIRES_LIEN_RELEASE` | source-verified |
| Ledger | `postLedgerEntry` | one `cash`/`crop_sales` posting; consumes lot | source-verified |
| Instant-sale guard | `isFruitInstantSaleBasis` | relabelled basis → `INSTANT_SALE_ONLY` | source-verified |
| Spot/elevator parity | `spotQuoteForLot`, `sellSpotLot` | unpriced crop cannot settle | source-verified |
| Direct channel | `markets.json` channels | no channel lists `cherry` | source-verified (catalog) |
| Processing | `PROCESSING_LINES` aliases | no `cherry` alias | source-verified |

## Notes

- No anti-mint finding: the only cash path reads `lot.valueCents` from state and
  ignores caller price/grade keys; the `sell_perennial_fruit` handler never reads
  a price argument.
- CH-08 (Low): the generated schema for `sell_perennial_fruit` does not require
  `lotId`; an omitted id yields `NO_SUCH_LOT` rather than `VALIDATION_ERROR`.
- CH-15 (Low): refused-lot disposal (`disposePerennialFruitLot`) posts the paid
  disposal but does not consult `lienSaleGuard`; the donation caller reaches it
  before the shared settlement guard.
