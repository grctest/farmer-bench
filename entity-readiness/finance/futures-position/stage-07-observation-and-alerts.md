# Stage 7 — Observation and alerts (futures position)

Verdict: **partial** — `get_futures_positions` discloses marks, P&L, floors and enabling tool, but expiry is not a named deadline. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `get_futures_positions` reports mark/unrealized/initial+maintenance margins | source-verified | `quotes.ts:550-590` | pass |
| `enablingTool: 'close_position'` in result | source-verified | `quotes.ts:588` | pass |
| `buildObservation` alerts validated | source-verified | `observe.ts:338-341` | pass |
| Futures expiry in `namedDeadlines` | source-verified | `observe-alerts.ts:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** `get_futures_positions`, `get_observation`.
- **Registration/availability:** phase `*`, readOnly.
- **Handler:** `quotes.ts#getFuturesPositionsTool`.
- **Engine mutation:** none.
- **Scheduler/Night:** nightly marks reflected in disclosure.
- **Persisted state/invariants:** persisted reads re-run invariants.
- **Observation/alert:** enabling tool present; expiry absent from deadline list.
- **Ledger/NAV:** no divergence.
- **Fix refs:** F-09.
