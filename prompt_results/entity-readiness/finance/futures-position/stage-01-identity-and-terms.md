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

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. FUT-03 underscore constants are aliases, not a second authority. Post-remediation context: FUT-01 — readout calls `market-system.ts#futuresMaintenanceFloorCents`, so the displayed floor includes the standing uplift. Current authoritative symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
