# Stage 3 — Pricing and settlement math (futures position)

Verdict: **pass** — `futuresSettlementEntries` pays `max(0, margin+P&L)` and books losses past margin to `accounts_payable`, with live callers in both voluntary close and forced liquidation. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `futuresSettlementEntries` exists | source-verified | `engine/market-system.ts:910-948` | pass |
| `max(0, margin + pnl)` cash return | source-verified | `market-system.ts:913-917` | pass |
| Loss beyond margin → `accounts_payable` | source-verified | `market-system.ts:929-936` | pass |
| Live caller in `close_position` | source-verified | `tools/registry/markets.ts:968` | pass |
| Live caller in forced liquidation | source-verified | `market-system.ts:979,1399` | pass |
| Mark converges to spot with bounded carry | source-verified | `markets.ts#futuresMarkPriceCents:498-520` | pass |

## Full trace

- **Public tool/action + schema:** `close_position` / `close_position`; schema omits `positionId` (F-01).
- **Registration/availability:** one entry, order 64, phase M/A/E.
- **Handler:** `markets.ts:939-...` — engine mark via `futuresMarkPriceCents`, P&L, `futuresSettlementEntries`.
- **Engine mutation:** position removed, ledger posted, `finance.cashCents` refreshed.
- **Scheduler/Night:** `enforceFuturesMaintenance` force-closes positions below the floor and posts the same settlement entries.
- **Persisted state/invariants:** `market.positions` removal; ledger balanced by `postLedgerEntry`.
- **Observation/alert:** `get_futures_positions` reports unrealized P&L before close.
- **Ledger/NAV:** balanced cash/margin/marketing/other_income/accounts_payable entries; no unbalanced-ledger throw on adverse P&L.
- **Fix refs:** F-01 (schema only).
