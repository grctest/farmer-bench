# Stage 2 — Position shape

The agent needs a position object whose quantity, entry price, side and margin fields are the same fields the nightly settlement reads. `FuturesPosition` is a real, populated state shape carried on `MarketState.positions`, and both settlement paths read exactly those fields, so the core data contract is coherent. The gaps are at the edges: expiry fields are written and never consumed, no live position is ever surfaced back to the agent, and no mark or equity is persisted between nights.

## What works

- `FuturesPosition` is defined at `src/farmbench/engine/markets.ts:33-43` with `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side: 'long'|'short'`, `entryPriceCents` and `marginCents`. `MarketState.positions?` carries the array (`:25`). [[lat.md/events-markets#Contracts and futures]]
- `buy_futures` populates every field from engine state and arguments at `src/farmbench/tools/registry/markets.ts:1239-1251`: quantity from `qty`/`quantityBu`, side from validated `side`, entry price from `marketPrice`, margin from the 8% rate, and an id derived from year/day/count.
- The two settlement consumers read the same shape: forced liquidation at `src/farmbench/engine/market-system.ts:765-778` uses `side`, `entryPriceCents`, `quantityBu`, `marginCents`; voluntary close at `registry/markets.ts:1313-1321` uses the same fields. There is no parallel "shadow" position type.

## What is broken or missing for an AI agent

- **Expiry fields are dead.** `expiryDay` and `expiryYearIndex` are assigned only at `registry/markets.ts:1243-1247` and have no reader anywhere in `src/` or `tests/`; no nightly code settles a position when its delivery day passes. A position can be held past expiry indefinitely with no automatic cash settlement, so the "delivery consequences" in [[lat.md/events-markets#Contracts and futures]] are not implemented for futures.
- **No live position view.** `MarketState.positions` is never projected into `buildObservation` (`observe.ts:667`) and no read tool lists it (see Stage 1), so the shape is real but opaque.
- **Margin is a single scalar.** `FuturesPosition.marginCents` stores only the initial deposit; there is no persisted mark, unrealized P&L, equity, or maintenance-call flag, so the agent cannot audit how close a position is to liquidation between nights.

## How to fix

- On the nightly market tick, close or roll positions where `expiryYearIndex/expiryDay` has passed, reusing `futuresSettlementEntries` so margin and P&L reach cash; add a seeded test asserting settlement on the expiry day.
- Project `MarketState.positions` into `Observation.futures.positions` (Stage 1 fix) and persist `markCents`, `unrealizedPnlCents`, `equityCents` on the position or a dedicated clearing seam.
- Give position ids a collision-safe source (counter/uuid) so `enforceFuturesMaintenance`'s id-based filter cannot remove a different position (Stage 5).

## Evidence

Source-verified: `markets.ts:25,33-49`; `registry/markets.ts:1239-1251,1313-1321`; `market-system.ts:765-778`; `observe.ts:667`; expiry fields occur only at `registry/markets.ts:1243-1247`. No runtime probe (EIO), see folder README.
