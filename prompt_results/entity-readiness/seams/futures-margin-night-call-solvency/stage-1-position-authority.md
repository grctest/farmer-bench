# Stage 1 - Position authority

Verdict: **fully functional** (source-verified).

Contracts, quantity and entry price come from state and the engine quote; a
caller price is never accepted.

## Evidence matrix

| Item | Value |
| --- | --- |
| Public tool | `buy_futures` `src/farmbench/tools/registry/markets.ts:1050` |
| Handler | `markets.ts:1056-...` |
| Entry price | `futuresQuoteCents` `src/farmbench/engine/markets.ts:616`, called `markets.ts:1083-1090` |
| Quantity | caller `qty`/`quantityBu` (`markets.ts:1098-1105`); that is position sizing, not a price |
| Margin | `FUTURES_INITIAL_MARGIN_RATE` 0.08 on the engine notional (`markets.ts:1111-1115`, `markets.ts:126`) |
| Persisted state | `state.market.positions[]` (`FuturesPosition` `markets.ts:101-122`) |
| Ledger | margin debit / cash credit at open (`markets.ts:1149-...`) |
| Evidence class | source-verified |

## Trace

1. Crop must be bushel-deliverable (`markets.ts:1058-1063`).
2. The delivery day is validated 1..365 and the term-structure quote is taken
   from market state (`markets.ts:1066-1097`); no caller price key is read.
3. The position stores the engine `entryPriceCents` and the 8% margin
   (`markets.ts:1136-1148`).
