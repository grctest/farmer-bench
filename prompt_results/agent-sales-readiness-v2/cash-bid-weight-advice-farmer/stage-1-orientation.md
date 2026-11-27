# Stage 1 — Orientation

The agent needs an observation tool that exposes current cash bids and weight advice before deciding what to sell.

## What works

- `manage_markets` is registered once (`tools/registry.ts:63,118`) and its tool description advertises report calendar, bid and weight actions (`tools/registry/market-rhythm.ts:20-29`).
- Exact quotes are available through `get_market_prices`/`get_market_offers` (`tools/registry/observe.ts:746,1324`) and the default observation publishes a `saleableLots` slice with `enablingTool:'sell_spot'` (`engine/observe-views.ts:325-375`). `[[lat.md/tools#Observations]]`

## What is broken or missing for an AI agent

- `buildObservation` contains **no bid or advice field**: a search of `observe.ts`/`observe-views.ts` finds no `cashBid`/`weightClass` projection. The only market hint is the `market_rhythm` opportunity ("Opt into scheduled market report days", relevance 5, `profit-opportunities.ts:284-288,622`), which describes a different action.
- A text-only agent must guess that `manage_markets action=bid`/`action=weight` exist; the default view never names them.

## How to fix

- Add `cashBids`/`weightAdvice` arrays to `Observation` built from `cashBidCents` and a state-bound `weightClassAdvice`, with per-lot/herd alerts carrying `enablingTool:'manage_markets'` and exact arguments; relabel/raise the opportunity relevance.

## Evidence

- `tools/registry/market-rhythm.ts:20-96`; `tools/registry.ts:63,118`; `observe.ts`/`observe-views.ts` (no bid/advice slice; `observe-views.ts:325-375` for the sale-lot slice); `profit-opportunities.ts:284-288,622`.
- Probe unrun (EIO); absence verified by source search and caller trace.
