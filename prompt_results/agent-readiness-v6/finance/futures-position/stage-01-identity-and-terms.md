# Stage 1 — Identity and terms — futures position

Verdict: **Functional**. The published margin/carry/convergence constants are single-sourced; the prompt-cited underscore names are aliases, not stale tables. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `FUTURES_INITIAL_MARGIN_RATE = 0.08` | source-verified | `engine/markets.ts:88-101` | present |
| Maintenance/carry/convergence constants | source-verified | `markets.ts:88-111` | present |
| Alias names resolve to canonical values | source-verified | `markets.ts:109-111` | FUT-03 informational |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `open_futures`, `get_futures_positions`, `close_position` |
| Exact schema | market domain aliases admitted |
| Registration / availability | markets domain |
| Handler | uses catalog/market price, quantity bushels |
| Engine mutation | position with mark, entry price, notional |
| Scheduler/Night caller | market-system Night pass marks and enforces margin |
| Persisted state / invariants | `state.market.positions[]` |
| Observation / alert | `get_futures_positions`, futures_expiry |
| Ledger / NAV settlement | margin and P&L post once |
| Exact source symbols | `FUTURES_INITIAL_MARGIN_RATE`, `market-system.ts#futuresSettlementEntries` |
| Evidence class | source-verified |

## Findings raised here
FUT-03 (Low, informational, source-verified): underscore constants are aliases; no divergent table.
