# Stage 2: Night mark

Verdict: **Pass (fully functional)** · Evidence class: **source-verified**

## Complete seam trace

| Item | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | `nightlyPositionMarks` read path surfaced via `get_futures_positions` / observation position book | `market-system.ts#nightlyPositionMarks:1947-1955`; `quotes.ts:680-718` | source-verified |
| Handler | `markFuturesToMarket` writes `markCents`, `unrealizedCents`, `marginFloorCents` and `lastMarkYearIndex`/`lastMarkDay` once per position | `market-system.ts#markFuturesToMarket:1963-1985` | source-verified |
| Mutation | Marks are state projections only — no cash posting at mark time | `market-system.ts:1970-1984` | source-verified |
| Night caller | `createMarketSystem` Night branch calls `settleExpiredFutures` then `markFuturesToMarket` then `enforceFuturesMaintenance`, in that fixed order | `market-system.ts:548-558` (`:553-555`) | source-verified |
| Observation | `futuresPositionMarks` reports one `{positionId, pnlCents, marginBalanceCents, marginFloorCents}` row per open position; `nightlyPositionMarks` combines futures + open options | `market-system.ts#futuresPositionMarks:1870-1884`, `#nightlyPositionMarks:1947-1955` | source-verified |
| Ledger effect | **None at mark** — realized P&L is booked once at close/expiry by `futuresSettlementEntries`; mark and settlement cannot double-count | `market-system.ts:1957-1962`, `#futuresSettlementEntries:1180-1222` | source-verified |
| Settlement caller | `settleExpiredFutures` posts once at stored expiry using the same term-structure mark, then removes the position; `close_position` posts once at voluntary close | `market-system.ts#settleExpiredFutures:1993-2098`; `markets.ts#close_position:1297-1379` | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Mark read via `get_futures_positions` and observation book (`quotes.ts:680-718`, `observe-views.ts:1368-1424`) |
| Reachable | Pass | Night pass runs unconditionally when an open position exists (`market-system.ts:548-555`) |
| Executed | Pass | One `markFuturesToMarket` call per Night, one row per position (`:554`, `:1970-1984`) |
| Effective | Pass | Mark from `futuresMarkPriceCents` at the completed clock, same authority as entry/close/expiry (`market-system.ts#futuresMarkOf:1843-1867`) |
| Observable | Pass | `nightlyPositionMarks`/`futuresPositionMarks` publish mark, P&L, margin and floor (`:1870-1884`) |
| Settled | Pass | No cash at mark; single settlement posting at close/expiry (`:1957-1962`, `:2059-2064`) |
| Repeatable | Pass | Expiry settlement removes positions before the next Night (`:2088-2097`); expiry and close cannot both fire |

## Trace and notes

- Night order is hash-significant and explicit: `settleExpiredFutures` → `markFuturesToMarket` → `enforceFuturesMaintenance` → limit orders → option marks (`market-system.ts:553-558`). An expired position is settled and removed before it can be marked or margin-called again.
- `futuresMarkOf` uses the stored expiry-based term structure; the Night mark equals the engine close on the expiry day, so the mark reconciles with the single close/expiry posting.
- The mark is deterministic from state (crop, side, entry, quantity, market prices, year/day) with no caller amount.

Findings: none.
