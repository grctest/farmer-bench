# Stage 1 — Orientation

**Question:** does `buildObservation` surface lot grade, buyer bids and any discount
schedule before a sale?

## What the design docs say

- `lat.md/events-markets.md#Markets and prices` (lines 9–15): every quote is state-derived
  and can be re-read by settlement, observation and tools without recomputation drift;
  `sell_spot` settles "the explicitly graded lot by id through `sellSpotLot`".
- `lat.md/crops.md#Engine-authoritative settlement` (lines 209–217): `spotQuoteForLot` is
  the single pre-sale quote chain used by settlement and observation; a grade downgrade
  always cuts payable cash.
- `lat.md/enterprise-economics.md#Chains and sale paths` (lines 39–41): the grade table is
  the canonical `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` table.
- `lat.md/tools.md#Observations` (lines 25–41): sales and storage slices are bounded by
  `SALES_SLICE_LIMIT`/`SALES_SLICE_CHAR_BUDGET`.

## What the code shows

- `src/farmbench/engine/observe.ts#buildObservation` assembles the sales view through
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` and attaches it at
  `observe.ts` line 4353 (`{ sales: salesView }`).
- For each saleable lot the slice publishes `grade` (line 1331), `gradeDiscountRate`
  (1333, from `canonicalGradeDiscountRate`), `buyerStandingMultiplier` (1334),
  `netQuoteCentsPerUnit` (1335), `spotQuoteCentsPerUnit`/`spotQuoteSource` from
  `spotQuoteForLot` (1315, 1348–1349), moisture/test-weight/protein, dockage preview and
  `enablingTool: 'sell_spot'` (1363).
- Bound: `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT` = 4 and
  `#SALES_SLICE_CHAR_BUDGET` = 900 (lines 41, 48, 86). Only the first four lots by id are
  shown, and slices are dropped to fit the character budget.
- The full discount table is readable via the registered read-only
  `src/farmbench/tools/registry/quotes.ts#getQualitySchedule` (`get_quality_schedule`,
  phase `*`), which publishes `gradeDiscounts` and `canonicalGradeDiscounts`
  (quotes.ts lines 390–391).
- The authoritative per-lot quote is also readable via
  `src/farmbench/tools/registry/quotes.ts#getSpotQuote` (`get_spot_quote`, phase `*`),
  which returns `SpotLotQuote` from `src/farmbench/engine/markets.ts#spotQuoteForLot`
  with `enablingTool: 'sell_spot'` (quotes.ts line 140).
- Buyer bids/premia/basis are readable via the registered read-only
  `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix` (`get_elevator_matrix`,
  phase `*`, lines 789–933), which prints each destination's premium, basis, discount and
  drying cents. The observation slice itself only carries the standing multiplier, not
  per-buyer bids.

## What works

- Lot grade and its rate are visible before a sale, with the same table settlement reads.
- The pre-sale quote is the same `spotQuoteForLot` chain that `sellSpotLot` consults.
- Both the grade schedule and the buyer matrix have enabling read-only tools in every
  phase, so the agent can orient without hidden state.

## What is broken or missing for an AI agent

- **Buyer bids are not in the observation.** The agent must call `get_elevator_matrix`
  (or `sell_spot` with delivery enforcement) to compare destinations. That is a real
  extra round in a 10-round phase, but the enabling tool exists, so this is a Low gap.
- **Only four lots appear.** On a diversified farm with more than four stored lots, the
  sales slice silently omits the rest (`SALES_SLICE_LIMIT = 4`); the agent must call
  `get_spot_quote` per lot id. Low.
- **The full discount schedule is out of band.** The observation shows only the per-lot
  `gradeDiscountRate`; the published table (needed to reason about a future grade) is one
  tool call away via `get_quality_schedule`. Low.

## How to fix

- Add a bounded `buyerBids` summary (top destination per crop with premium/basis) to the
  sales slice, or raise `SALES_SLICE_LIMIT` when the char budget allows.
- Include `gradeDiscountTable` (or a pointer with the top three bands) inside the sales
  slice so an agent can plan a regrade without a separate call.

## Evidence

Source-verified: `engine/observe.ts#buildObservation`,
`engine/observe-views.ts#buildSalesObservationSlices`,
`engine/observe-views-slices.ts#SALES_SLICE_LIMIT`, `engine/markets.ts#spotQuoteForLot`,
`tools/registry/quotes.ts#getSpotQuote`, `#getQualitySchedule`,
`tools/registry/logistics.ts#getElevatorMatrix`, `tools/registry.ts#TOOL_REGISTRY`.
Docs: `lat.md/events-markets.md`, `lat.md/crops.md`, `lat.md/tools.md`.
