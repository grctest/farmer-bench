# Stage 2 - Position shape

Does `FuturesPosition` carry quantity, entry price and margin fields that
settlement reads?

**Verdict: Functional, with one stale comment.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Fields | `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents` | `src/farmbench/engine/markets.ts:97-125` |
| Mark fields | `markCents`, `unrealizedCents`, `lastMarkYearIndex/Day` | `src/farmbench/engine/markets.ts:110-119` |
| Call fields | `marginCallDeadlineDay`, `marginCallYearIndex` | `src/farmbench/engine/markets.ts:120-124` |
| Settlement reads | expiry, quantity, side, entry, margin | `src/farmbench/engine/market-system.ts:1197-1236`, `:2000-2075` |
| Maintenance reads | mark, entry, quantity, side, margin | `src/farmbench/engine/market-system.ts:1356-1430` |

## Trace

Every field is consumed:
`quantityBu`/`entryPriceCents`/`side` price P&L; `marginCents` is released;
`expiryDay`/`expiryYearIndex` drive settlement and the term-structure mark;
the call fields drive liquidation; the mark fields are refreshed nightly.

The interface doc comment says "8% initial, 4% maintenance"
(`markets.ts:100-101`) while the live constant is
`FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` (`markets.ts:127-134`). The constant
is the authority; the comment is stale (FM-2, Low).

## What works

- Position shape is complete for settlement, marking and liquidation.

## What is broken

- Stale doc comment (4% vs 6%).
- `marginFloorCents` is persisted by `markFuturesToMarket`
  (`market-system.ts:1985-1993`) but is not declared on the interface and is
  read nowhere (FM-3, Low).

## Fix

Update the comment to 6% and either declare `marginFloorCents` on
`FuturesPosition` or drop it from the persisted mark.

## Evidence class

source-verified.
