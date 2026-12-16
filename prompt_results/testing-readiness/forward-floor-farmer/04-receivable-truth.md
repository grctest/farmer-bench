# Path 4 - Receivable truth

Claim under test: no receivable may post at the forged floor price.

## Source evidence (source-verified)

- The contract stores only the band-clamped `priceCentsPerUnit` /
  `basisCentsPerUnit` (`marketing-contracts.ts:561-598`), so every downstream
  read starts from bounded terms.
- Delivery settlement (`settleDueForwardContracts`, `marketing-contracts.ts`
  around `:1131`):
  - `hta` unpriced floats at delivery spot; a priced HTA keeps its locked price
    (one-shot lock);
  - `basis` pays `deliverySpot + bounded basis`;
  - `min_price` pays `max(stored floor, deliverySpot)`;
  - `forward`/`deferred_pay` pay the stored engine price.
- The settlement price is then multiplied by the persisted buyer standing
  `priceMultiplier` (`getBuyerStanding`), never by a caller value.
- Lots are matched by product, unit and quantity; pledged lots are skipped by
  `lienSaleGuard`; moisture-rejected bushels are excluded from shortfall
  (`lat.md/environmental-systems.md#Fail-closed gates and recovery`).
- Shortfall books a buyback at spot + `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`
  (15c) (`marketing-contracts.ts:1316,1625`), so walking away is priced.

## Observed state changes

Inventory lots decrease, `cash` increases by delivered revenue, and for
`deferred_pay` `receivableCents` is written and later settled; shortfall writes
`shortfallQuantity` and a marketing/crop-sale buyback.

## Rejection codes

`CONTRACT_BUYER_BLOCKED`, `CONTRACT_MOISTURE_REJECTED` (lot excluded),
`INSUFFICIENT_LOT`/shortfall path, lien blocks surface with `pay_off_lien`.

## Score effect

Delivered revenue is cash; a shortfall is a loss; a receivable is an asset until
settled.

## Verdict

PASS (source-verified). A forged floor has no storage slot to survive in: the
payable is `max(bounded floor, spot)` and cannot exceed the band edge.
