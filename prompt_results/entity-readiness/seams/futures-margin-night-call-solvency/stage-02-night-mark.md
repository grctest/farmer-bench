# Stage 2 — Night mark

Verifies the Night pass marks once per position with a deterministic, state-derived price and writes one settlement entry set.

| Claim | Evidence | Class |
|---|---|---|
| Night sequence fixed | `engine/market-system.ts:326-331` calls `settleExpiredFutures`, `markFuturesToMarket`, `enforceFuturesMaintenance`, then limit orders/options | source-verified |
| One mark per position per night | `markFuturesToMarket:1418-1442` maps each open position, stamping `markCents`, `unrealizedCents`, `lastMarkYearIndex/Day` | source-verified |
| Marks are state postings, not cash | comment at `:1409-1413`; realized P&L booked once at close/expiry via `futuresSettlementEntries` | source-verified |
| Balanced settlement entries | `futuresSettlementEntries:918-960` debits cash for returned margin, credits `margin`, and posts P&L to `marketing`/`other_income`/`accounts_payable` | source-verified |
| Expiry removes position | `settleExpiredFutures:1530-1539` filters settled ids, so close and expiry cannot both settle | source-verified |

**Trace:** Night → mark → `position.markCents`/`unrealizedCents` → (floor breach) → `futuresSettlementEntries` → ledger.
**Verdict:** PASS.
