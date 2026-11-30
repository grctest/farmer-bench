# Stage 7 — Observation and alerts — futures position

Verdict: **Partial**. Expiry deadlines now include next-year positions; the maintenance floor readout is the remaining disclosure defect.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| futures_expiry with enabling tool | source-verified | `observe-alerts.ts#namedDeadlines` | present (FUT-02 fixed) |
| maintenanceFloorCents readout | source-verified | `quotes.ts:645` | reproduces FUT-01 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_futures_positions` |
| Exact schema | read-only |
| Registration / availability | markets domain |
| Handler | projects positions with mark, P&L, floors |
| Engine mutation | none |
| Scheduler/Night caller | observation refresh |
| Persisted state / invariants | positions |
| Observation / alert | expiry deadlines, floor readout |
| Ledger / NAV settlement | read-only |
| Exact source symbols | `namedDeadlines`, `get_futures_positions` |
| Evidence class | source-verified |

## Findings raised here
FUT-01; FUT-02 resolved.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. FUT-03 underscore constants are aliases, not a second authority. Post-remediation context: FUT-01 — readout calls `market-system.ts#futuresMaintenanceFloorCents`, so the displayed floor includes the standing uplift. Current authoritative symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
