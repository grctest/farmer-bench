# Stage 3 — Position fields

The agent needs `FuturesPosition` to carry an expiry that settlement can actually distinguish — near versus deferred must lead to different marks, margin calls or delivery outcomes. The field exists (`expiryDay`, `expiryYearIndex`), but a repo-wide trace finds **no reader** in pricing, settlement, observation or invariants. The position is real state with a real margin ledger entry, yet its expiry is inert metadata.

## What works

- `FuturesPosition` is a concrete exported interface (`src/farmbench/engine/markets.ts:33-42`) with `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents` and `marginCents`; `MarketState.positions` carries an array of them (`:25`).
- `buy_futures` constructs the position with all fields and appends it to `market.positions` (`src/farmbench/tools/registry/markets.ts:1240-1252,1278-1281`), so the expiry is durably written into run state and would be hashed into canonical state identity ([[lat.md/simulation#Determinism]]).
- `close_position` looks the position up by `id`, marks it, settles P&L and removes it (`registry/markets.ts:1298-1354`). `enforceFuturesMaintenance` iterates every open position nightly and force-liquidates those below the 4% floor (`src/farmbench/engine/market-system.ts:758-812`, wired at `:184-188`).
- `futuresSettlementEntries` (`market-system.ts:709-751`) always produces a balanced posting, including an `accounts_payable` credit when loss exceeds margin, so an adverse position cannot throw an unbalanced-ledger error ([[lat.md/events-markets#Contracts and futures]]).

## What is broken or missing for an AI agent

- **Expiry is write-only (F-03).** The only references to `expiryDay`/`expiryYearIndex` on a futures position are the interface (`markets.ts:36-37`) and the writer (`registry/markets.ts:1243-1247`). `close_position` marks with `marketPrice(market, position.crop)` (`registry/markets.ts:1313-1314`), and `enforceFuturesMaintenance` marks the same way (`market-system.ts:766-768`); neither consults expiry.
- **No expiry convergence or delivery.** There is no code path that, on reaching `expiryDay`/`expiryYearIndex`, delivers the grain, settles the position at an expiry price, or rolls it forward. Positions persist until the agent closes them or a margin breach liquidates them.
- **No expiry deadline or alert.** `buildObservation`'s deadline loop covers `state.market?.contracts` only (`src/farmbench/engine/observe.ts:1711-1737`); `market.positions` are never surfaced as deadlines, so the agent gets no warning that a deferred entry is approaching expiry.
- **No invariant guard on futures positions.** `assertStateInvariants` validates `market.contracts` in detail (`src/farmbench/engine/state/invariants.ts:1051-1155`) but has no loop for `market.positions`; invalid expiry, negative quantity or duplicate ids would pass.
- **ID collision risk (F-08).** Position ids are `FUT-${year}-${day}-${(positions.length + 1).padStart(3,'0')}` (`registry/markets.ts:1239`). After closing a middle position, reopening on the same day regenerates an id that may duplicate a surviving position's id, which `close_position` (findIndex by id, `:1303-1305`) and liquidation notices (`:801`) would then confuse.

## How to fix

- Add a `futuresMarkPrice(market, position, clock)` helper that uses the expiry-specific quote (Stage 2) and, at/after expiry, converges to the settlement price; call it from both `close_position` (`registry/markets.ts:1313`) and `enforceFuturesMaintenance` (`market-system.ts:766`).
- Add an expiry-processing branch in `createMarketSystem`'s night path (`market-system.ts:185-188`) that settles or rolls positions whose `expiryYearIndex*365 + expiryDay` has been reached, posting through `futuresSettlementEntries`.
- Add a `futures:expiry:<id>` deadline in `buildObservation` (`observe.ts:1711-1737`) and a positions validation loop (unique ids, 1..365 expiry, positive quantity, valid side) in `assertStateInvariants` (`invariants.ts:1051-1155`). Replace length-based ids with a monotonically increasing counter in `MarketState`.

## Evidence

- Source-verified: `markets.ts#FuturesPosition:33-42,25`; `registry/markets.ts:1239-1252,1278-1281,1298-1354`; `market-system.ts:709-751,758-812,184-188`; `observe.ts:1711-1737`; `state/invariants.ts:1051-1155`.
- Wiki links: [[lat.md/events-markets#Contracts and futures]], [[lat.md/simulation#Determinism]], [[lat.md/state-model]].
- Repo-wide grep for `expiryDay`/`expiryYearIndex` shows only the definition, the `buy_futures` writer, and unrelated lease/sprayer-hygiene fields — no futures reader. The `--seed 1` probe cannot exercise this because the shipped driver never opens a position (F-09/F-11).
