# Stage 1 - Orientation

Can the agent see futures tools, margin balances and cash before opening a position?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Futures position book is exposed | `get_futures_positions` `src/farmbench/tools/registry/quotes.ts:653-701` | source-verified | Pass |
| Term structure is exposed before entry | `get_futures_curve` `src/farmbench/tools/registry/quotes.ts:143-206` | source-verified | Pass (year-index mismatch, Low) |
| Margin asset is readable | `futuresMarginAssetCents` `src/farmbench/engine/market-system.ts:1349-1351` | source-verified | Pass |
| Cash is readable | `state.finance.cashCents`, ledger `cash` `src/farmbench/engine/finance-system.ts` composers | source-verified | Pass |
| Observation slice shows positions | `buildSalesObservationSlices` `src/farmbench/engine/observe-views.ts:883-952` | source-verified | Pass with defects |
| Observation maintenance floor equals enforced floor | `src/farmbench/engine/observe-views.ts:901-917` vs `src/farmbench/engine/market-system.ts:1110-1119` | source-verified | Fail |

## Trace

- Public tools: `get_futures_positions` (phase `*`, read-only), `get_futures_curve` (phase `*`, read-only), `buy_futures`/`close_position`/`deposit_futures_margin` (phase `M/A/E` or `*`).
- Availability: no domain prerequisite; `availableToolsForState` filters by phase only (`src/farmbench/tools/registry.ts:747-770`).
- Engine mutation: none in the read tools.
- Persisted state: `MarketState.positions` (`src/farmbench/engine/markets.ts:101-122`), `margin` ledger asset (`src/farmbench/engine/ledger.ts:64`).
- Observation: `slices.marketPositions.futures[]` carries `marginCallRisk`, `markCents`, `unrealizedCents`, `marginCents`, `marginAssetCents`.
- Ledger/NAV: `margin` is an asset account and is applied in NAV (`src/farmbench/engine/scoring.ts:695`, `:813`, `:841`).

## What works

The agent can discover the curve, its open book, cash and posted margin before trading. The enabling tools are named in the reads.

## What is broken

1. `marginCallRisk` is computed from `entryPriceCents * quantityBu * 6%`, ignoring the live mark, the standing factor and the actual `marginCents` equity test used at Night. A position can be flagged (or not) differently from what `enforceFuturesMaintenance` will do.
2. `marginAssetCents` is the total across all positions and is repeated on every row, so a per-position reading is ambiguous.
3. `get_futures_curve` quotes `deliveryDay < today` in the current year (`quotes.ts:190-191`) while `buy_futures` rolls it to the next year (`registry/markets.ts:1071-1074`); the displayed quote can be for a different contract than the one bought.

## How to fix

Compute the observation floor through `futuresMaintenanceFloorCents(state, position, mark)` and report per-position margin, not the aggregate. Pass `quoteExpiryYearIndex` in the curve read exactly as `buy_futures` does.
