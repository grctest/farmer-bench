# Findings and fixes — grain-grade haircut

Severity is relative to this sales lens. Evidence tags: S = source-verified (direct current-source read), R = runtime-probed (Node native-TS helper execution), A = committed-artifact (published reference/test).

## Active findings

### F13-02 (Medium) — `get_market_offers` shows an unhaircut quote [S]
`src/farmbench/tools/registry/observe.ts:1549-1584` computes `spotPriceCents = marketPrice(market, marketCrop(crop.id)) || base.amount_cents` (`:1567-1568`), ignoring `GRADE_DISCOUNTS` and buyer standing, while `sell_spot` pays `settledLotPriceCents`. Fix: rename the field `rawMarketPriceCents` and add `enablingTool: 'get_spot_quote'`, or derive it from `spotQuoteForLot`.

### F13-03 (Medium) — grade/quote slice can be pruned by the sales budget [S]
`observe-views.ts:322` caps sales slices at 4 rows, `:329` sets a 900-char budget, and `boundSalesSlices` (`:363-373`) deletes whole slices in prune order (`:332-350`), where `saleableLots` sits seventh. Fix: pin `saleableLots` before pruning or raise the budget for the grade/quote slice.

### F13-04 (Low) — same-named helpers disagree in units [S]
`engine/elevator.ts:306-316` exports `gradeDiscountTableCents`/`gradeDiscountCents`, which return a **rate**, while `market-sale-paths.ts#gradeDiscountFromPriceCents` (`:145`) returns **cents**. Fix: rename the elevator helper `gradeDiscountRateForGrade`, keep a deprecated alias, and state the unit in both doc comments.

### F13-05 (Low) — seller price arg advertised then rejected [S]
`tools/input-schema-fallbacks.json` lists `priceCents` for `sell_spot`, but `markets-tool-sell-spot.ts:187-199` refuses it with `CALLER_PRICING_IGNORED`. Fix: remove the key from the fallback set or mark it always-ignored in the description.

## Resolved / now-fixed since prior audit
- **F13-01 (was High, dead helper): FIXED.** `gradeDiscountFromPriceCents` has a live caller at `logistics.ts:1735-1739`; the haircut is applied inside the payable price by `qualityAdjustedPriceCents` (`market-sale-paths.ts:215`). Numerical agreement confirmed by runtime probe. [S+R]
- **Missing grade-schedule / authoritative-quote tools: FIXED.** `get_quality_schedule` (`quotes.ts:357`, table at `:376-378`) and `get_spot_quote` (`quotes.ts:109`) are exposed. [S]
- **Observation lacked grade/quote: FIXED.** `observe-views.ts:656-680` publishes grade, haircut rate, authoritative quote and `enablingTool`; committed test asserts parity. [S+A]
- **"Advisory-only haircut" seam: CLOSED.** `settledLotPriceCents` (`market-sale-paths.ts:215,271-284`) puts the haircut in cash; `sellSpotLot` (`markets.ts:838-910`) posts it. [S+R]
- **Caller pricing rejected / engine quote authoritative:** `markets-tool-sell-spot.ts:187-199`, `markets.ts:838`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` dispatcher probe was executed; the sealed reference year (`docs/reference/scripted-year-baseline.json`) carries this lens at seed 3 with `deltaCents: 28940, pass: true`. Helper-level numbers were probed at runtime via Node's native TypeScript loader.
