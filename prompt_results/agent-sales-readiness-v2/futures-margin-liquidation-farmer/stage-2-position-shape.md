# Stage 2 — Position shape

Settlement can only read fields that the position actually stores. `FuturesPosition` now carries mark/equity/unrealized fields in addition to the original quantity, entry and margin, so nightly MTM and expiry have something to write.

## What works

- `FuturesPosition` (`src/farmbench/engine/markets.ts:50-66`) stores `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents`, plus optional `markCents`, `unrealizedCents`, `lastMarkYearIndex`, `lastMarkDay`. The mark fields were absent in v1 and are now persisted.
- `buy_futures` populates the full position, including the parsed `deliveryDay`/expiry year and the 8% margin (`src/farmbench/tools/registry/markets.ts:747-772`), and appends it to `market.positions` (`:798-802`).
- The fields are consumed by `markFuturesToMarket` (`src/farmbench/engine/market-system.ts:1034-1052`), `settleExpiredFutures` (`:1069-1095`), `close_position` (`registry/markets.ts:834-855`) and the observation view (`observe-views.ts:391-425`). [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- Position ids are still derived from `market.positions.length + 1` (`src/farmbench/tools/registry/markets.ts:759`). After a close and reopen on the same day the suffix can repeat; `close_position` finds by `findIndex` (`:828-834`) and liquidation filters by `id` (`market-system.ts:865-867`), so a duplicate id can close or liquidate the wrong position.
- No invariant validates `market.positions` (the invariant hub validates `market.contracts` only), so invalid expiry/side/quantity would pass silently.

## How to fix

Allocate ids from a monotonic counter on `MarketState` that survives closes, key removal by array index or a unique internal key, and add a positions-validation loop (unique ids, 1..365 expiry, positive quantity, valid side). [[lat.md/validity#Publication gates]]

## Evidence

- `src/farmbench/engine/markets.ts:50-66`; `src/farmbench/tools/registry/markets.ts:747-772,798-834`; `src/farmbench/engine/market-system.ts:1034-1052,1069-1095,865-867`; `src/farmbench/engine/observe-views.ts:391-425`.
- Probe unavailable; source-verified.
