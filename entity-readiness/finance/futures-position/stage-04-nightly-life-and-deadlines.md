# Stage 4 — Nightly life and deadlines (futures position)

Verdict: **partial** — mark-to-market and forced liquidation run at Night; expiry/maintenance deadlines are not named in observation and the maintenance threshold is documented incorrectly. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Night mark updates and margin enforcement | source-verified | `market-system.ts:1448`, `#enforceFuturesMaintenance:957` | pass |
| Forced liquidation posts notice and releases margin | source-verified | `market-system.ts:979-1010` | pass |
| Convergence over 120 days | source-verified | `markets.ts#futuresMarkPriceCents:498-520` | pass |
| Futures expiry in `namedDeadlines` | source-verified | `observe-alerts.ts:378` | **fail (F-09)** |
| Maintenance threshold documented as 4% | source-verified | `markets.ts:800`, `market-system.ts:957` | **fail (F-04)** |

## Full trace

- **Public tool/action + schema:** none for Night; `get_futures_positions` read path.
- **Registration/availability:** market system runs each night from `createMarketSystem`.
- **Handler:** `enforceFuturesMaintenance`, `futuresMarkPriceCents`, `futuresSettlementEntries`.
- **Engine mutation:** position removal, ledger posting, notice.
- **Scheduler/Night:** `runTick` night phase; 1460 ticks/year.
- **Persisted state/invariants:** `market.positions`, cash from ledger.
- **Observation/alert:** `get_futures_positions` marks + `enablingTool: 'close_position'`; `namedDeadlines` omits expiry (F-09).
- **Ledger/NAV:** forced loss past margin becomes `accounts_payable`, counted as a liability.
- **Fix refs:** F-04, F-09.
