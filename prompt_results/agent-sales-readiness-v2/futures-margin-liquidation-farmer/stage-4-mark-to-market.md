# Stage 4 - Mark-to-market

Does `futuresSettlementEntries` post a real P&L entry each night from the live
close?

**Verdict: Functional, with a deliberate split: marks persist, P&L realizes at
close/expiry.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Night order | settle expired -> mark -> enforce maintenance | `src/farmbench/engine/market-system.ts:552-560` |
| Mark | stored expiry priced through the same term-structure quote as entry | `src/farmbench/engine/market-system.ts:1964-1996`, `src/farmbench/engine/markets.ts:750-777` |
| Persisted fields | `markCents`, `unrealizedCents`, margin floor, mark date | `src/farmbench/engine/market-system.ts:1980-1993` |
| Realized settlement | balanced entries at close/expiry/liquidation | `src/farmbench/engine/market-system.ts:1197-1236` |
| Close caller | `close_position` posts P&L and releases margin | `src/farmbench/tools/registry/markets.ts:1280-1345` |
| Expiry caller | `settleExpiredFutures` | `src/farmbench/engine/market-system.ts:2000-2075` |

## Trace

Each Night the position is marked against the engine quote for its stored
expiry, and the mark plus unrealized P&L are persisted on the position. The
cash P&L is booked once, when the position actually closes (agent close,
expiry or forced liquidation), through `futuresSettlementEntries`. This is
deliberate: posting the unrealized move to cash every night and again at close
would double count. The mark is the input to maintenance enforcement, so it is
not cosmetic.

## What works

- Nightly mark is real, expiry-aware and persisted.
- Realized P&L posts exactly once through a balanced helper.

## What is missing

- Nothing for this stage; the split is documented in the source.

## Fix

None.

## Evidence class

source-verified.
