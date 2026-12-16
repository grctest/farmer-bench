# Stage 2: Night mark

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | No tool; Night pass only | `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Reachable | Open positions | `market-system.ts:1352-1354` |
| Executed | `markFuturesToMarket` persists `markCents`, `unrealizedCents`, floor and mark date once per position | `market-system.ts:1970-1995` |
| Effective | Settlement at close/expiry uses the same term-structure mark | `market-system.ts:1187-1229`, `:2000` |
| Observable | `nightlyPositionMarks` reports one row per futures and option position | `market-system.ts:1954-1968`; `observe-views.ts:1383-1411` |
| Settled | Marks are state postings, not cash; realized P&L books once at close/expiry | `market-system.ts:1966-1969` |
| Repeatable | `markCents` is a stored mark, so a replay re-reads the same value | `market-system.ts:1372-1374` |

## Trace and notes

- The nightly mark and the realized settlement are deliberately split: unrealized marks never post cash, and `settleExpiredFutures`/`close_position` book the realized entry once (`market-system.ts:2000`).
- `futuresSettlementEntries` produces balanced entries including an `accounts_payable` leg for a loss beyond margin (`:1187-1229`).
- Expiry removes the position, so close and expiry cannot both settle it (`:2000`).

Findings: none.
