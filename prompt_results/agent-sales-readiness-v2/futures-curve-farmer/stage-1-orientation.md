# Stage 1 — Orientation

The agent must see expiries and curve quotes before entering a position. Expiry and mark are now visible after entry through the `marketPositions` observation slice, but there is no pre-trade curve read tool and `get_market_offers` still shows a flat forward markup rather than a term structure.

## What works

- `SalesObservation.marketPositions` exposes `expiryDay`, `expiryYearIndex`, `entryPriceCents`, `markCents` and `enablingTool:'buy_futures'` for each open position (`src/farmbench/engine/observe.ts:643-644`; `src/farmbench/engine/observe-views.ts:391-425`). The `hedge_futures` opportunity is protected from being crowded out (`src/farmbench/engine/observe.ts:13-29`).
- `get_market_offers` returns spot and buyer delivery slots (`src/farmbench/tools/registry/observe.ts:1324-1360`); `observation`/`get_observation` expose cash and finance state.
- `buy_futures`'s result discloses `quoteSource:'engine-term-structure'`, `spotPriceCents` and `entryPriceCents` (`src/farmbench/tools/registry/markets.ts:800-809`), so after entry the agent can see that the entry differed from spot. [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- `futuresQuoteCents` is never surfaced by a read tool (only two callers: `src/farmbench/engine/markets.ts:508` and `src/farmbench/tools/registry/markets.ts:707`). An agent cannot compare a near and deferred quote before paying margin.
- `get_market_offers.forwardPriceCents` is `forwardOfferPriceCents(spot)` (`observe.ts:1354`) — a flat 4.5% markup for every delivery day (`src/farmbench/engine/marketing-contracts.ts:341-354`). This is the only "deferred" number a provider sees, and it is not the futures curve.
- No `MARGIN_CALL_WARNING`/curve alert exists; `hedge_futures` is a generic lever, not a quote comparison. [[lat.md/tools#Observations]]

## How to fix

Add a read-only `get_futures_curve` tool that calls `futuresQuoteCents` for a published ladder of delivery days and returns `{deliveryDay, quoteCents, carryBps, seasonalFactor}` plus the current spot; project a compact `futuresCurve` slice into `Observation` when a market exists.

## Evidence

- `src/farmbench/engine/observe.ts:13-29,643-644`; `src/farmbench/engine/observe-views.ts:391-425`; `src/farmbench/tools/registry/observe.ts:1324-1360`; `src/farmbench/engine/markets.ts:450-488`.
- Retry-verified callers of `futuresQuoteCents`: only `markets.ts:508` and `registry/markets.ts:707`.
- Probe unavailable (EIO); source-verified.
