# Stage 4 — Engine quote

The agent needs one authoritative per-unit price that the sale actually pays, derived from market state and quality rather than from a caller. That price exists: `counterpartySalePriceCents` supplies a market-price × reputation quote, and `settledLotPriceCents` grades and floors it so a stale book value cannot mint money. The live caller chain is real, but no read tool returns the final number before the sale, so the agent can only reconstruct it from published components.

## What works

- `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:814-832`) computes `basePriceCents = marketPrice(state.market ?? createMarketState(), crop)` and multiplies by `reputationPriceMultiplier(getReputationScore(state, counterpartyId))` (`src/farmbench/engine/reputation.ts:60-64,94-100`), clamped to ≥1. Its doc states the base always comes from market state, never a caller. Its only production caller is the `sell_spot` quote at `src/farmbench/tools/registry/markets.ts:201-205`; the other caller is a unit test (`tests/unit/engine/p2-observation-market-paths.test.ts:51-69`).
- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-192`) is the authoritative grading step: `qualityAdjustedPriceCents` applies `GRADE_DISCOUNTS` (`:22-40,61-69`), and a lot's own book value may exceed the quote only when an explicit quality/IP signal is present — otherwise it is clamped to `Math.min(settledValue, gradeAdjustedMarketPrice)` with the graded market quote as a hard floor (`:152-184`). This is the explicit anti-mint guard. [[lat.md/marketing-channels#Elevator and freight]]
- `sell_spot` feeds lot `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex`, and `grade` plus `basePriceCentsPerUnit`/`marketPriceCentsPerUnit` into that helper (`markets.ts:440-473`), then applies the certification premium and passes `effectivePrice` to `sellSpotLot` (`:474-480,529-538`). The result echoes `priceCentsPerUnit` and `effectivePriceCentsPerUnit` (`markets.ts:658-659`).
- `gradeDiscountFromPriceCents` (`market-sale-paths.ts:48-57`) and its alias are used by the live elevator settlement path (`src/farmbench/tools/registry/logistics.ts:31,850-858`); the old table helper in `elevator.ts` is explicitly documented as a legacy lookup. [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- **F-03 — no tool returns the authoritative quote.** `get_market_prices` and `get_market_offers` expose raw `marketPrice` only (`src/farmbench/tools/registry/observe.ts:748-752,1339-1356`); `manage_markets action=bid` exposes a noisy ±2% draw (`src/farmbench/engine/market-rhythm.ts:131-147`); `get_market_standing` exposes delivery standing, not reputation (`src/farmbench/tools/registry/market-channels.ts:184-203`). The agent can see `get_reputation` scores (`tools/registry/community.ts:69-99`) but must itself reproduce `marketPrice × (0.95 + score/1000)` and the lot grading clamp to know what `sell_spot` will pay.
- The quote moves with reputation as sales settle: `recordSaleReputation` grants +1/+2 per sale (`reputation.ts:154-161`), called at `markets.ts:539`. A reconciliation that assumes a fixed market price will drift by up to ±5%, so "cash rose by exactly the engine quote" is only provable with the post-sale echo at `markets.ts:658-659`, not from a pre-sale read.
- `counterpartySalePriceCents` falls back to `createMarketState()` when `state.market` is absent (`market-system.ts:824`); it returns 0 on a non-positive base (`:825-827`), in which case `sell_spot` falls back to catalog `base_price` (`markets.ts:209-210`). That fallback is reasonable but not documented in any tool description.

## How to fix

- Add a read-only `get_spot_quote` tool that, for a `lotId`, calls the same `counterpartySalePriceCents` → `settledLotPriceCents` chain and returns `quoteCentsPerUnit`, `gradeAdjustedFloorCents`, `reputationScore` and `premiumPct`, so the pre-sale number equals the post-sale `effectivePriceCentsPerUnit`.
- Include `reputationPriceMultiplier(score)` in `get_market_offers` data (`observe.ts:1339-1356`) with a clear label distinguishing raw `spotPriceCents` from the payable quote.
- Cite the catalog fallback explicitly in the `sell_spot` description and in the new quote tool.

## Evidence

Source-verified caller chains: `engine/market-system.ts:814-832` ← `tools/registry/markets.ts:201-205` (+ test `tests/unit/engine/p2-observation-market-paths.test.ts:51-69`); `engine/market-sale-paths.ts:22-69,109-192` ← `tools/registry/markets.ts:440-480`, `tools/registry/logistics.ts:850-858`, `tools/registry/market-channels.ts:523`, `tools/registry/markets-specialty.ts:744`; `engine/reputation.ts:60-64,94-100,154-161` ← `tools/registry/markets.ts:539`. Probe did not call `sell_spot`; quote wiring is source-verified. [[lat.md/events-markets#Markets and prices]] [[lat.md/marketing-channels]]
