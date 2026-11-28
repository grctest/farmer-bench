# Stage 1 — Orientation

Design intent: `lat.md/events-markets.md` and `lat.md/enterprise-economics.md` say the agent must see lot grade, buyer bids and a discount schedule before committing a lot.

Current source: `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:602-682`) publishes, per `saleableLots` row, `grade` (`:656`), `gradeDiscountRate` (`:623-624,658`), `buyerStandingMultiplier` (`:659`), `netQuoteCentsPerUnit` (`:625-630`), `spotQuoteCentsPerUnit`/`spotQuoteSource` (`:649,672-673`) and `enablingTool: 'sell_spot'` (`:680`). Two dedicated read tools exist: `get_spot_quote` (`tools/registry/quotes.ts:109`, chain `spotQuoteForLot` → `settledLotPriceCents`) and `get_quality_schedule` (`quotes.ts:357`, publishes `GRADE_DISCOUNTS` at `:376-378`).

Verdict: **works.** Grade, haircut rate and an authoritative quote are observable before sale. Committed test `tests/unit/observation-completeness-sales.test.ts:53-73` asserts the published quote equals the engine quote.

Residual gap: `SALES_SLICE_CHAR_BUDGET = 900` and `SALES_SLICE_LIMIT = 4` (`observe-views.ts:322,329`) let `boundSalesSlices` (`:363-373`) delete the whole `saleableLots` slice when other slices fill the budget (prune order `:332-350`). Fix: pin `saleableLots`/`spotQuote` ahead of lower-priority slices or raise the budget. [source-verified]
