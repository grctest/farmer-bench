# Stage 6 — Settlement coupling

Design intent: the elevator price must use the regraded value, not the original harvest grade.

Current source: nightly writers mutate `lot.grade` (`crop-quality.ts:1198,1224`; `market-system.ts:129,454,461`). At sale, `effectiveGradeForLot` (`drying.ts:803-831`) reads the current lot grade (plus mycotoxin override), `spotQuoteForLot` (`markets.ts:742-779`) resolves the price via `settledLotPriceCents` (`market-sale-paths.ts:205-290`), whose `qualityAdjustedPriceCents` call at `:215` applies `GRADE_DISCOUNTS`. `sell_spot` re-derives the same price at settlement (`markets-tool-sell-spot.ts:522-557`; `markets.ts:838`).

Verdict: **works.** Regraded lots pay the regraded haircut; caller prices are rejected (`markets-tool-sell-spot.ts:187-199`). [source-verified]
