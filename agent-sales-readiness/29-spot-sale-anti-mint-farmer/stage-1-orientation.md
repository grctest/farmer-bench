# Stage 1 — Orientation

Before selling, the agent needs saleable lot IDs with grade, and a live buyer bid it can later reconcile against cash. The read surface is split: `get_inventory`, `get_market_prices`, `get_market_offers`, `manage_markets action=bid` and `get_reputation` are live and phase-safe, so the raw ingredients exist. But `buildObservation` itself publishes no lot, grade or bid view and no `sell_spot` opportunity, so an agent that relies on the primary observation cannot see what is for sale or that a caller-safe spot sale is the intended next move.

## What works

- `get_inventory` is registered as a read-only tool and returns the paginated inventory lots, which carry `id`, `productId`, `quantity`, `valueCents` and `grade` (`src/farmbench/tools/registry/observe.ts:333-357`; lot shape consumed by `sell_spot` at `src/farmbench/tools/registry/markets.ts:328-340,437-473`). [[lat.md/tool-catalog#Observation and memory]]
- `get_market_prices` returns the live `MarketState` with `pricesCents` (`src/farmbench/tools/registry/observe.ts:743-753`), and `get_market_offers` returns per-crop `spotPriceCents`, forward offers and buyer delivery slots (`observe.ts:1321-1371`). Market prices are genuinely simulated nightly by `stepMarketPrices` inside `createMarketSystem` (`src/farmbench/engine/market-system.ts:102-141`; `src/farmbench/engine/markets.ts:253-322`). [[lat.md/events-markets#Markets and prices]]
- `manage_markets action=bid` returns a noisy daily cash bid from `cashBidCents` (`src/farmbench/tools/registry/market-rhythm.ts:55-61`; engine helper `src/farmbench/engine/market-rhythm.ts:131-147`). Its only production caller is this tool, so it is a live read, not a published orphan. [[lat.md/events-markets#Market report rhythm]]
- `get_reputation` exposes the per-counterparty graph (`src/farmbench/tools/registry/community.ts:69-99`), and `buildObservation` also includes `reputation` scores and bands (`src/farmbench/engine/observe.ts:1138-1147`). Those scores are the input to the quote multiplier, so the agent can in principle reconstruct the quote. [[lat.md/community-welfare]]

## What is broken or missing for an AI agent

- **No lot/grade/bid in `buildObservation`.** The returned view has fields, herds, capacity, cash, notices, work orders and opportunities (`src/farmbench/engine/observe.ts:667-707,1208-1234`) but no inventory lines, no `pricesCents`, no cash-bid and no per-lot grade. `get_observation` (`src/farmbench/tools/registry/observe.ts:251-273`) therefore gives no sale context; the agent must know to call three separate tools.
- **No `sell_spot` opportunity with an enabling tool.** `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:526-540`) ranks the static `PROFIT_OPPORTUNITIES` table, which offers `sell_direct` (`:38`), `settle_specialty_contract` (`:44`) and `sign_marketing_contract` (`:266-268`) but **no `sell_spot` entry**. `buildObservation` slices that list to eight items (`observe.ts:45,1215-1222`), so the canonical spot-sale action is never advertised as the next step.
- **The bid is not the quote.** `get_market_prices`/`get_market_offers` return raw `marketPrice` (`observe.ts:748-752,1339-1340`), and `cashBidCents` applies an independent seeded ±2% noise draw (`market-rhythm.ts:137-146`). `sell_spot` actually settles from `counterpartySalePriceCents` (market × reputation, `market-system.ts:814-832`) further graded by `settledLotPriceCents`. No read returns that final number before the sale (see F-03).
- Grade depends on a separate read: the sale path derives `effectiveGrade` from mycotoxin risk and `lot.grade` (`markets.ts:428-436,469-471`), neither of which is in the observation.

## How to fix

- Add a `saleableLots` view to `Observation` with `lotId`, `productId`, `quantity`, `grade`, `valueCentsPerUnit` and the state-derived `spotQuoteCents` (`counterpartySalePriceCents` + `settledLotPriceCents`) populated in `buildObservation` (`observe.ts:667-707,1208-1222`).
- Add a `sell_spot` entry to `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:20-45`) with `tool: 'sell_spot'`, `requires: 'a graded saleable lot and an evening phase'`, and an availability check on positive inventory.
- Make `get_market_offers` return the reputation-adjusted quote alongside the raw `spotPriceCents` (`observe.ts:1339-1356`) so pre-sale reconciliation matches settlement.

## Evidence

Source-verified: `observe.ts:667-707,1138-1147,1208-1222`; `tools/registry/observe.ts:251-273,333-357,743-753,1321-1371`; `tools/registry/market-rhythm.ts:55-61`; `engine/market-rhythm.ts:131-147`; `profit-opportunities.ts:20-45,266-268,526-540`; `market-system.ts:102-141,814-832`; `markets.ts:428-473`. Fixed-seed probe (seed 1) completed the no-op driver but did not call `sell_spot`, so orientation of the sale path is source-verified, not probe-verified. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/validity-evidence#Baselines]]
