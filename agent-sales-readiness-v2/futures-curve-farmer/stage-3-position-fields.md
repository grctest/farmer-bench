# Stage 3 — Position fields

Settlement can only differentiate contracts if expiry survives into state and is read. Current source passes: `FuturesPosition` stores `expiryDay`/`expiryYearIndex`, and three live paths now consume them.

## What works

- `FuturesPosition` (`src/farmbench/engine/markets.ts:50-66`) stores `expiryDay`, `expiryYearIndex`, `entryPriceCents`, `marginCents` and MTM fields. `buy_futures` writes the parsed expiry (`src/farmbench/tools/registry/markets.ts:759-772`).
- Readers now exist: `futuresMarkPriceCents` uses the stored expiry for the deferred quote/convergence (`src/farmbench/engine/markets.ts:494-518`, called from `close_position` at `registry/markets.ts:841-845`, MTM at `src/farmbench/engine/market-system.ts:1035-1040`, and expiry at `:1081-1085`); `settleExpiredFutures` filters by the expiry date (`:1071-1075`). The observation view echoes both expiry fields (`src/farmbench/engine/observe-views.ts:422-423`). [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- `market.positions` still has no invariant validation (the invariant hub checks `market.contracts` only), and ids are derived from `positions.length + 1` (`src/farmbench/tools/registry/markets.ts:759`), so a same-day close/reopen can duplicate an id and expiry-bearing positions are not uniquely guaranteed.
- `enforceFuturesMaintenance` ignores the stored expiry and marks at plain spot (`src/farmbench/engine/market-system.ts:837-839`), so a forced liquidation does not use the expiry-aware mark that MTM and close use.

## How to fix

Add a positions invariant loop (unique ids, 1..365 expiry, positive quantity, valid side) and a monotonic id source; make maintenance call `futuresMarkPriceCents` with the stored expiry so every reader agrees. [[lat.md/validity#Publication gates]]

## Evidence

- `src/farmbench/engine/markets.ts:50-66,494-518`; `src/farmbench/tools/registry/markets.ts:759-772,841-845`; `src/farmbench/engine/market-system.ts:837-839,1035-1040,1071-1075,1081-1085`; `src/farmbench/engine/observe-views.ts:422-423`.
- Probe unavailable; read paths verified from source.
