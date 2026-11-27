# Findings and fixes — grain-grade haircut

Severity ranks are relative to this sales lens: High = published authority dead or materially wrong for the agent; Medium = observable value can be misread; Low = naming/contract confusion. All items are **source-verified**; no runtime probe was run.

## F13-01 (High) — Published "live" discount helper has zero callers
`gradeDiscountFromPriceCents` is defined at `src/farmbench/engine/market-sale-paths.ts:145-151` with alias `gradeDiscountCents` at `:154`; neither is called anywhere else in `src/farmbench/**/*.ts`. `lat.md/catalog-domains.md:37` still says "the live grade discount is `gradeDiscountFromPriceCents`". The live chain is `qualityAdjustedPriceCents` (`market-sale-paths.ts:158-166`) <- `settledLotPriceCents` (`:215`) <- `spotQuoteForLot` (`markets.ts:763`) <- `sell_spot` (`markets-tool-sell-spot.ts:522`). **Fix:** update the doc citation to `qualityAdjustedPriceCents`; delete the helper or make `spotQuoteForLot` publish its cents-valued haircut as a named receipt field.

## F13-02 (Medium) — `get_market_offers` shows an unhaircut quote
`src/farmbench/tools/registry/observe.ts:1550-1581` computes `spotPriceCents = marketPrice(...) || base.amount_cents` (`:1568-1569`), ignoring `GRADE_DISCOUNTS` and buyer standing, while `sell_spot` pays `settledLotPriceCents`. **Fix:** derive the field from `spotQuoteForLot` or rename it `rawMarketPriceCents` and point agents to `saleableLots[].spotQuoteCentsPerUnit`.

## F13-03 (Medium) — Sales-slice budget and missing schedule tool
`src/farmbench/engine/observe-views.ts:320-328,361-371` caps sales slices at 4 rows / 900 characters and prunes fields until they fit, so grade, haircut rate and quote detail can vanish. No public tool projects `GRADE_DISCOUNTS`. **Fix:** stop pruning `grade`, `gradeDiscountRate`, `spotQuoteCentsPerUnit` before `enablingTool`; add `get_grade_schedule` over `GRADE_DISCOUNTS`.

## F13-04 (Low) — Same-named helpers disagree in units
`src/farmbench/engine/elevator.ts:306-316` exports `gradeDiscountCents`/`gradeDiscountTableCents`, which return a **rate** (`:130-138`), while the dead `market-sale-paths.ts#gradeDiscountFromPriceCents` returns **cents**. **Fix:** rename the elevator helper to `gradeDiscountRateForGrade`, keep a deprecated alias, and state the unit in both doc comments.

## Accepted / not defects
- `sell_spot` refuses caller prices with `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:187-199`) and re-derives the quote at settlement (`markets.ts:838-856`).
- The haircut is inside cash: `settledLotPriceCents` (`market-sale-paths.ts:215`) -> `sellSpotLot` cash/ledger (`markets.ts:857-910`). The suspected "advisory-only haircut" seam is **closed**.
- Mycotoxin-suspect lots cannot be upgraded by a caller price (`:850-856`).
