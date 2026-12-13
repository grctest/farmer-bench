# Stage 6 - Caller-proof pricing at every outlet

**Prompt claim.** Verify `finishedGoodPriceCentsPerKg`, `settledLotPriceCents`, `GRADE_DISCOUNTS` and `buildSettlementTicket` compute price from persisted grade and line state, and that `sell_direct`/`sell_product` and every florist outlet carry no caller price argument - or, if one exists, that it is validated against the source price. Check that grade a earns strictly more than b/c, cull cannot be sold as a flower grade, and buyer standing/reputation move price only within published bands.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Register price authority | `value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:207-215`) | source-verified | PASS |
| Shared settlement reader | `market-sale-paths.ts#settledLotPriceCents` (`:474-720`) reads persisted grade and lot quality, never caller labels | source-verified | PASS |
| Grade table covers florist grades | `GRADE_DISCOUNTS`: florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65 (`grade-discounts.ts:67-73`) | source-verified | PASS |
| `sell_direct` ignores caller price/grade | price/grade keys echoed in `ignoredArgs` (`market-channels.ts:920-930`) | source-verified | PASS |
| `sell_product` ignores caller price | `FINISHED_GOOD_PRICE_ARGS` echoed (`markets.ts:930-945`) | source-verified | PASS |
| Grade comes from the persisted lot | `directEffectiveGrade` -> `persistedFlowerSaleGrade` for flower goods (`market-channels.ts:148-196`) | source-verified | PASS |
| a > b > c > cull | discounts 0 > 8% > 22% > 65%; `qualityAdjustedPriceCents` (`market-sale-paths.ts:398-405`) | source-verified | PASS |
| Cull cannot be sold as a premium flower grade | `channelAcceptsGrade` rejects cull unless the channel lists it (`direct-channels.ts:63-73`); cull channels are explicit (`:76-80`) | source-verified | PASS |
| Standing bounded | `clampStanding` 0..100 (`direct-channels.ts`), premium scaled by standing/100 (`directPremiumPct` `:92-...`) | source-verified | PASS |
| Reputation bounded | `reputationPriceMultiplier` applied inside `settledLotPriceCents` counterparty terms (`market-sale-paths.ts:609-628`) | source-verified | PASS |
| Elevator ticket path | `market-system.ts#buildSettlementTicket` and `gradeDiscountFromPriceCents`; finished-good gate at `:1611-1623` | source-verified | PASS |
| Graded bench lot priced from book, not a caller mark | `gradedLotPriceCentsPerKg` (`value-added-processing.ts:426-432`) | source-verified | PASS |

## Trace

Two lot families matter. A `processed_bouquet` lot prices from the flat 4,200c/kg register with the source florist grade haircut; at `sell_direct` the flower-grade branch omits `valueCents`, so the payable is the grade-adjusted channel quote (register x premium x standing), and at `sell_product` it is `qualityAdjustedPriceCents(register, grade)`. A `-GRADED` bench lot prices from its booked value per unit, capped by the market quote (`min(book, quote)` at `settledLotPriceCents:666-690`); the bench premium is therefore only realized if the florist channel quote exceeds book. No outlet accepts a caller price; the only schema drift is `product_id` not being read as a `crop` alias (FG-13).

## Findings

- FG-13 (Low): `sell_direct` schema admits `product_id`; the handler reads only `crop`/`cropId`.
