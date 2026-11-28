# Stage 1 — Orientation

Design intent: `lat.md/crops.md#Crop quality and rotation memory` and `lat.md/enterprise-economics.md` require test weight, protein band and the quality-price schedule before sale.

Current source: `buildSalesObservationSlices` (`observe-views.ts:602-682`) publishes `grade` (`:656`), `gradeDiscountRate` (`:658`), `proteinPct` (`:661`), `testWeightLbPerBu` (`:662`), `buyerStandingMultiplier` (`:659`), `netQuoteCentsPerUnit` (`:625-630`) and authoritative `spotQuoteCentsPerUnit` (`:672-673`). `get_quality_schedule` (`quotes.ts:354-381`) publishes the grade table, test-weight bands and malting premium; `get_spot_quote` (`quotes.ts:109`) is authoritative.

Verdict: **works.** Both bands and the schedule are observable. Residual: `get_market_offers` (`observe.ts:1549-1568`) still reports a raw `spotPriceCents`, and the 900-char slice budget (`observe-views.ts:329`) can drop the `saleableLots` slice; use the dedicated quote tools instead. [source-verified]
