# Stage 8 — Failure modes and recovery (futures position)

Verdict: **pass** — all enumerated failures are specific and non-destructive; adverse P&L is booked rather than throwing an unbalanced-ledger error. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Failure | Class | Source symbol | Result |
|---|---|---|---|
| Insufficient cash for margin | source-verified | `markets.ts:856-862` (`INSUFFICIENT_FUNDS`) | pass |
| Ineligible collateral / no quote | source-verified | `INVALID_HEDGE`, `UNKNOWN_COLLATERAL` | pass |
| Missed notice / forced liquidation | source-verified | `enforceFuturesMaintenance` notice (non-destructive) | pass |
| Covenant breach | source-verified | `lender.ts#checkLenderCovenants:781` | pass |
| Caller-forged price | source-verified | engine `futuresQuoteCents`, no caller price field | pass |
| Duplicate settlement | source-verified | position removed after close/liquidation | pass |
| Loss past margin | source-verified | `accounts_payable` branch at `market-system.ts:929-936` | pass |

## Full trace

- **Public tool/action + schema:** `buy_futures`, `close_position`, sale tools.
- **Registration/availability:** single registrations.
- **Handler:** rejection arms leave state unchanged; settlement always builds balanced entries.
- **Engine mutation:** `postLedgerEntry` guards balance; no partial writes.
- **Scheduler/Night:** forced liquidation posts and notifies in one pass.
- **Persisted state/invariants:** `market.positions`, ledger balance.
- **Observation/alert:** codes in canonical vocabulary.
- **Ledger/NAV:** no mint; losses become real payables.
- **Fix refs:** none blocking.
