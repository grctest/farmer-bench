# Gate 8 - Valued and refused correctly

Every crop/water-dependent outlet consumes the same persisted moisture,
drought-damage and safety truth; no caller label or weaker outlet launders it.

## Verified (source-verified)

- Crop lots settle through `settledLotPriceCents` from persisted grade,
  moisture and refusal evidence; shared consumption outlets gate bushel-only
  lots.
- Pivot/well/structure resale uses condition-derived resale and
  `auctionSettlement`; lien guards block pledged assets.
- Irrigation permit/well gates refuse at order time, so water cannot be used
  without a right.
- `resolveWaterCallerInput`/`WATER_CALLER_INPUT_HANDLING` classify caller
  moisture, right, depth, grade and price.

## Gaps

- `droughtOutletLotBlock` computes dock/refusal/zero-payable but the sale
  handler prices independently (F1), so a condemned lot can still sell.
- Caller `uniformityPct` at `inspect_pivot` and `irrigate_field` can still set
  the persisted delivery factor (F2), contradicting the published 'refused'
  classification.

## Verdict

Valuation is state-derived, but the drought gate and caller uniformity are not
fully closed.
