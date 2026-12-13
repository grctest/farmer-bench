# Stage 4 - Top-up

A margin deposit posts one cash transfer and raises the recorded margin once
per call - but the action has no idempotency key and the cure window is not
year-safe.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `deposit_futures_margin` (markets, phase `*`) | source-verified `src/farmbench/tools/registry/markets.ts:1356-1385` |
| Engine | `depositFuturesMargin` | source-verified `src/farmbench/engine/market-system.ts:1263-1352` |
| Position gate | unknown id -> `UNKNOWN_POSITION` | source-verified `market-system.ts:1278-1286` |
| Cash gate | positive integer amount and cash >= amount, else `INVALID_DEPOSIT` | source-verified `market-system.ts:1287-1293` |
| Posting | margin debit / cash credit | source-verified `market-system.ts:1294-1305` |
| Cure check | clears the call only when equity after >= floor after | source-verified `market-system.ts:1306-1318` |
| Margin write | `marginCents + amount` on the position | source-verified `market-system.ts:1319-1340`
| Idempotency | no request key; replay of the same call posts again | source-verified `market-system.ts:1263-1352`, `markets.ts:1362-1376` |
| Dispatcher idempotency | session-level cache by call id/args only | source-verified `src/farmbench/runner/dispatcher.ts:924-946` |
| Deadline scope | day number only; year stored separately | source-verified `market-system.ts:1392-1409`, `:1381-1383` |

## Trace

`deposit_futures_margin` -> `depositFuturesMargin` -> validates position and cash
-> posts cash->margin -> recomputes equity and floor -> clears the call fields
when cured, always raises `marginCents` -> persists the position and ledger.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - cash plus an open position.
- Executed: **pass** - one posting per call.
- Effective: **partial** (F4) - a retried call (new session, no call id) deposits
  twice, and the deposit has no upper bound. The cure state change is real.
- Observable: **pass** - result reports `marginCents`.
- Durable: **pass** - position and ledger persist.
- Cure window: **partial** (F1) - a call stamped on day 364 promises day 367 and
  the year mismatch liquidates it on the first Night of the next year.
