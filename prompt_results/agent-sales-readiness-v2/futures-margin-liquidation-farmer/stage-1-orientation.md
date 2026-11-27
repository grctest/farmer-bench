# Stage 1 — Orientation

Before opening a hedge the agent needs to see margin, cash and a way to inspect positions after entry. Current source now projects a full `marketPositions` slice into `Observation`, closing most of v1's blind-spot; a dedicated read tool for engine quotes is still absent.

## What works

- `SalesObservation.marketPositions` is declared (`src/farmbench/engine/observe.ts:643-644`) and populated from live state (`src/farmbench/engine/observe-views.ts:379-426`): each position exposes `id`, `cropId`, `side`, `quantityBu`, `entryPriceCents`, `markCents`, `unrealizedCents`, `marginCents`, `marginAssetCents`, `marginCallRisk`, `expiryDay`, `expiryYearIndex` and `enablingTool:'buy_futures'`.
- The margin asset reads from the ledger through `futuresMarginAssetCents` (`src/farmbench/engine/market-system.ts:911-913`), so the displayed margin is real, not echoed from the trade result.
- `get_market_offers` returns the current spot by crop (`src/farmbench/tools/registry/observe.ts:1324-1355`), and `get_observation` carries `cashCents`/finance state. [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- There is still no `get_market_price`/`get_futures_positions` read tool (retry-verified: no such registered names). An agent that wants a quote at an exact moment must use `get_market_offers`, whose `spotPriceCents` is a spot number, not the deferred mark that will govern its P&L.
- The `marginCallRisk` boolean is computed with a different mark and floor than enforcement (Stage 5), so orientation can mislead. [[lat.md/tools#Observations]]

## How to fix

Add a read-only `get_futures_positions` tool returning the same `marketPositions` view plus current engine close, and compute `marginCallRisk` from the exact liquidation predicate (`futuresMarkPriceCents`/spot mark and mark-based notional). Add a `MARGIN_CALL_WARNING` alert with `enablingTool:'close_position'` when equity approaches the floor.

## Evidence

- `src/farmbench/engine/observe.ts:643-644`; `src/farmbench/engine/observe-views.ts:379-426`; `src/farmbench/engine/market-system.ts:911-913`; `src/farmbench/tools/registry/observe.ts:1324-1355`.
- Probe unavailable (EIO); source-verified.
