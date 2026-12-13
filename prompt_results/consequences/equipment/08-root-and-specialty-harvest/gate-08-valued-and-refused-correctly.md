# Gate 8 - Valued and refused correctly

Root and flower outlets and implement sale/collateral consume the same grade,
contamination, safety and condition truth; no caller upgrade.

## Verified valuation (source-verified)

- **One price authority:** `settledLotPriceCents`
  (`market-sale-paths.ts:474`) prices the persisted lot grade through the
  canonical `GRADE_DISCOUNTS`, applies the crop refusal matrix, and never lets a
  booked lot value exceed the grade-adjusted quote.
- **Flowers:** every outlet resolves through `persistedFlowerSaleGrade`; a lot
  stamped to a failed cooler settles `cull` (`flower-enterprise.ts:509`), and a
  cull is refused at florist demand and routed to `sell_direct`.
- **Roots:** sugar beet falls back to the published 0.8x spot; potato/honey
  grade premiums are grade-table driven. `assertLotSaleable` applies the shared
  bushel-only gate to ornamentals.
- **Machine value:** `withRecomputedResale` is the single condition/resale
  write; auction uses `auctionRealisedGrossCents` and
  `resaleValueAtCondition`, and a leased machine cannot be auctioned.

## Refusal gaps

- `potatoOutletGradeDecision` (`POTATO_GRADE_OUTLET_ROWS`, processor refuses
  `sample`) is only returned as `potatoGradeAdvisory` data in specialty sale
  (`markets-specialty.ts:1600-1615`) and as `advisoryOnly: true` in
  `cropQualitySaleOverlay` (`crop-quality.ts:2404+`). Settlement still runs
  through the engine quote, so a sample-grade potato is discounted, not refused,
  at the processor (F4).
- Flower cull at a failed cooler is refused; a flower lot without a cooler link
  cannot be failed, so it keeps its pre-failure premium (F3).

## Verdict

Valuation is single-authority and caller-proof. The potato outlet refusal is
advisory, not enforced.
