# Gate 8 — Valued and refused correctly (`sunflower_flowers`)

Verdict: **Partial** (source-verified; runtime not re-probed). Every outlet reads the persisted
flower grade and the canonical haircut, and no bushel/test-weight conversion of a bunch lot
exists; but `settle_florist_demand` applies no cooling gate (F3), the culled settlement
remainder keeps its old book value (F7), and the holding-failure truth is read by the florist
settlement but not by the direct channel (which instead blocks on cooler serviceability).

## Trace tuple

- **Public tool/action and schema.** `sell_direct` (`florist_direct`, `flower_cull`),
  `settle_florist_demand`, `sell_product` (redirect), `sell_spot`/`settle_elevator` (refusal),
  `disposeFlowerLot` via forced sale/donation/processing.
- **Registration/availability predicate.** Market channels available in `M/A/E`; channel
  crop/grade lists in the catalog.
- **Handler.** `market-channels.ts#marketChannelsToolEntries`; `markets.ts#marketsToolEntries`;
  `diversification.ts` (`settle_florist_demand`).
- **Engine mutation.** Inventory removal, grade rewrite on leftovers, cash/crop_sales posting.
- **Scheduler/Night caller.** Not in the tick; agent sales only. Settlement notices at Night.
- **Persisted state.** Lot grade/vase life/value, `flowerDemand.settlements`, `marketSalePaths.directSales`.
- **Observation/alert.** Unit-refusal, cull-share, expiry and settlement notices.
- **Recovery action.** Choose another channel, hold/re-cool, dispose.
- **Buyer/disposal gate.** `florist_direct` (a/b/c), `flower_cull` (cull), florist annual cap,
  25¢/bunch disposal; bushel outlets refuse.
- **Ledger/NAV settlement.** `sellSpotLot` / `settleFloristDemand` post cash and sales once;
  NAV reads the remaining lot value.
- **Exact source symbols.** `flower-quality.ts#persistedFlowerSaleGrade` (235);
  `grade-discounts.ts#GRADE_DISCOUNTS` (15-67);
  `market-sale-paths.ts#settledLotPriceCents` (476), `#bushelOnlyLotBlock` (287);
  `flower-enterprise.ts#flowerLotMassPathRefusal` (61), `#FLOWER_BUNCH_ONLY_CODE` (52),
  `#settleFloristDemand` (470); `market-channels.ts#directSaleEffectiveGrade` (169),
  `#finishedGoodSaleGrade` (148), cooler gate (799-814).
- **Evidence class.** source-verified; committed-artifact (`markets.json`, `tests/unit/flowers.test.ts`).

## Source-derived pricing

- Grade authority: `lot.grade` if it is a flower grade, else `storageQuality.flowerQuality.grade`,
  else `cull`. Caller grade labels are echoed as ignored.
- Haircuts: `florist_a` 0, `florist_b` 0.08, `florist_c` 0.22, `cull` 0.65.
- `settledLotPriceCents` prices `min(book per-unit, market quote × grade multiplier)`; a caller
  price never exceeds the engine quote. Sample-grade and persisted-refusal gates apply first.
- `florist_direct` pays the 900¢ bunch quote with an 18 % channel premium scaled by standing;
  `flower_cull` pays −60 % and accepts only `cull`. `settle_florist_demand` pays the base market
  quote (no channel premium) within the 120–480 bunch annual cap and refuses cull lots.
- `bushelOnlyLotBlock` refuses every bunch lot at spot/elevator/futures/drying/insurance paths;
  `sell_product` redirects raw flower lots to `sell_spot`/`sell_direct`; `oil_crush` is limited
  to oilseed `sunflower` in pounds. No bunch→bushel or bunch→lb sale conversion was found.

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes | Yes | Partial | Yes | Yes | Yes — bunch-only | Yes |
| Stand | Yes | Yes | Yes | Partial | Yes | Yes | Yes | Yes |
| Bunch lot | Yes | Yes | Partial | Yes | Yes | Yes | Partial (F3, F7) | Yes |
| Rotation/outlet | Yes | Yes | Partial | Yes | Yes | Yes | Yes | Yes |

## Notes

- A `cull` lot cannot enter `florist_direct`; the handler routes it to the paid disposal or the
  cull channel. A warm-held or over-age lot is already `cull` through Night decay, so all
  outlets see the same persisted label.
- An unheld lot is never `flowerLotHoldingFailed`, so `settle_florist_demand` can settle it at
  full grade with no cooler on the farm; `sell_direct` would at least require a serviceable
  cooler to exist (F3).
- Held lots in a failed cooler are forced to `cull` by `settleFloristDemand`, while
  `sell_direct` blocks on `COOLING_REQUIRED` and would sell them at premium after a repair.
