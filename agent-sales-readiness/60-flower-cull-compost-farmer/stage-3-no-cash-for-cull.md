# Stage 3 — No cash for cull

The dispatcher must refuse a cull sale rather than posting phantom cash. The zero-quote guard is real; the default haircut lets an unquoted cull grade pay instead of being refused.

## What works

- `settledLotPriceCents` returns `priceCentsPerUnit: 0` with `source: 'market-grade'` when `gradeAdjustedMarketPriceCents <= 0` (`market-sale-paths.ts:139-147`); booked lot value and counterparty floors cannot lift a zero quote (`:137-138`).
- `spotQuoteForLot` propagates a zero base price to a zero quote (`markets.ts:612-623`), and `sellSpotLot` asserts positive sale amounts (`markets.ts:683`, `assertSaleAmounts`), so a zero-price sale cannot post cash.
- `sell_direct` rejects a lot with no reference price with `INVALID_SALE` / "no reference price available" (`market-channels.ts:740-746`).
- Booked value is capped by the graded quote (`market-sale-paths.ts:184-198`), so a downgrade can only reduce cash.

## What is broken or missing for an AI agent

- **The cull grade is not unquoted.** A lot graded `florist_cull` gets `gradeDiscountRate = 0.05` (`grade-discounts.ts:64`, `market-sale-paths.ts:58-60`), so `qualityAdjustedPriceCents = round(price × 0.95)` (`:76-84`) and the sale pays 95% of base. The zero-quote guard never fires (F-01).
- `gradeMultiplier` (`market-sale-paths.ts:234-238`) returns `max(0.25, min(1.5, 0.95)) = 0.95` for an unknown cull grade on product-style paths; a cull lot priced through `sellLivestockProduct`/finished-good routes would also pay.
- `GRADE_MULTIPLIERS` (`market-sale-paths.ts:223-231`) is derived from the same table, so there is no independent "unsellable" override.
- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) protects against caller marks, but a caller can still choose *which lot* to sell; without a cull-grade sale gate the handler cannot refuse the cull lot itself.

## How to fix

1. Add `florist_cull` to `GRADE_DISCOUNTS` with a haircut of 1.0 (so `qualityAdjustedPriceCents` returns zero) and to `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`).
2. Add a named `CULL_LOT_UNSELLABLE` gate in `sell_spot`/`sell_direct` that checks the lot grade and returns the lot id and enabling disposal tool before quoting.
3. Make `gradeMultiplier` return 0 for grades in `UNSOUND_LOT_GRADES` rather than the neutral default.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts:58-84,123-208,223-238`; `engine/grade-discounts.ts:19-64`; `engine/markets.ts:612-623,683`; `tools/registry/market-channels.ts:740-746`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { crop: 'pumpkin', lotId: '<lot>', quantity: 10, priceCents: 999999 })` with a lot forced to grade `florist_cull`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: engine quote used and cull paid at 95% of base, not rejected. [[lat.md/enterprise-economics#Chains and sale paths]]
