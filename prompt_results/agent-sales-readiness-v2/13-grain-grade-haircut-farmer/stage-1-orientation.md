# Stage 1 — Orientation

Check: Does `buildObservation` surface lot grade, buyer bids and any discount schedule before a sale?

## What works
 `buildObservation` (`src/farmbench/engine/observe.ts:2280-2287`) delegates to `buildObservationContext`/`buildObservationTail`; the tail calls `buildSalesObservationSlices` (`observe.ts:3093`), defined in `src/farmbench/engine/observe-views.ts:601`. For each saleable lot, `readGrainLotQuality(lot)` (`observe-views.ts:620`; helper `src/farmbench/engine/harvest.ts:657-683`) supplies `grade`, `moisturePct`, `proteinPct`, `testWeightLbPerBu` and `phiViolated`; `canonicalGradeDiscountRate(grade)` (`observe-views.ts:622-623`; `src/farmbench/engine/elevator.ts:301-302`) supplies the exact haircut; `netQuoteCentsPerUnit` (`:624-629`) applies `1 - rate` and the buyer-standing multiplier. Each row publishes `spotQuoteCentsPerUnit` from `spotQuoteForLot` (`:648`, `:671-672`) and `enablingTool: 'sell_spot'` (`:679`). This is a real pre-sale decision surface, cited by [[lat.md/tool-catalog#Observation and memory]] and [[lat.md/enterprise-economics#Chains and sale paths]].

## What is broken or missing for an AI agent
 `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1550-1581`) still sets `spotPriceCents = marketPrice(...) || base.amount_cents` (`:1568-1569`) with no grade haircut, no reputation multiplier and no lot identity; an agent that prices from that tool overstates a discounted lot. `SALES_SLICE_LIMIT` is 4 and `SALES_SLICE_CHAR_BUDGET` is 900 characters (`observe-views.ts:320-328`), and `boundSalesSlices` (`:361-371`) drops whole fields in `SALES_SLICE_PRUNE_ORDER` until the budget fits, so grade/bid detail can disappear on a busy farm. There is no `get_grade_schedule` read tool projecting `GRADE_DISCOUNTS`; the agent can only infer a band rate from lots it already holds. `src/farmbench/tools/input-schema-fallbacks.json` lists `sell_spot` with `lotId`, `quantity`, `qty`, `priceCents` keys; the price key is accepted by schema then rejected by the tool (see Stage 4).

## How to fix
 Derive `get_market_offers` quotes from `spotQuoteForLot`/`spotQuoteCentsPerUnit` instead of raw `marketPrice`, or label the field `rawMarketPriceCents`. Raise or expose the sales-slice budget and stop pruning `grade`/`gradeDiscountRate` before `enablingTool`. Add a small read-only `get_grade_schedule` tool over `GRADE_DISCOUNTS`.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
