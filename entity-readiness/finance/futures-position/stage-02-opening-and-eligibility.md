# Stage 2 — Opening and eligibility (futures position)

Verdict: **partial** — opening derives entry price, quantity and margin from state and posts once, but `side` is absent from the exported schema. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `buy_futures` single entry, phase M/A/E | source-verified | `tools/registry/markets.ts:795` | pass |
| Entry price from engine term structure, not caller | source-verified | `markets.ts:821-830` (`futuresQuoteCents`) | pass |
| Initial margin 8% of notional | source-verified | `markets.ts:851-855` | pass |
| Insufficient-margin rejection is specific/non-destructive | source-verified | `markets.ts:856-862` | pass |
| Unique id and single margin posting | source-verified | `markets.ts:875-905` | pass |
| `side` in exported schema | source-verified | absent | **fail (F-01)** |

## Full trace

- **Public tool/action + schema:** `buy_futures` / `buy_futures`; generated schema has `crop`, `qty`, `quantityBu`, `deliveryDay` but not `side`.
- **Registration/availability:** one entry, order 63; no availability predicate.
- **Handler:** `markets.ts#buyFuturesTool:801-926` — `futuresQuoteCents`, `FUTURES_INITIAL_MARGIN_RATE`, `postLedgerEntry`.
- **Engine mutation:** `state.market.positions` append; `margin`/`cash` posting.
- **Scheduler/Night:** `enforceFuturesMaintenance` checks equity against the maintenance floor nightly.
- **Persisted state/invariants:** `FuturesPosition` fields; market seam invariants.
- **Observation/alert:** `INVALID_HEDGE`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` specific codes.
- **Ledger/NAV:** margin debits `margin`, credits cash.
- **Fix refs:** F-01, F-04.
