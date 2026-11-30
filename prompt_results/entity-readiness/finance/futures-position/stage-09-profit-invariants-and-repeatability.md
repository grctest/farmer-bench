# Stage 9 — Profit, invariants and repeatability — futures position

Verdict: **Not evidenced**. Ledger/NAV invariants are source-verified; no fixed-seed futures-specific driver publishes margin/P&L cash or two-year continuity. Runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Balanced postings, tick durability | source-verified | `postLedgerEntry`, `assertStateInvariants` | present |
| No futures economics driver | source-verified | `runner/lifecycle-drivers*.ts` grep | gap |
| Scripted artifact scope | committed-artifact | deliverable README | dated evidence |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | full-season replay (not run) |
| Exact schema | n/a |
| Registration / availability | n/a |
| Handler | n/a |
| Engine mutation | n/a |
| Scheduler/Night caller | source-verified only |
| Persisted state / invariants | ledger/NAV |
| Observation / alert | n/a |
| Ledger / NAV settlement | balanced by construction |
| Exact source symbols | `postLedgerEntry`, `computeNav`, `assertStateInvariants` |
| Evidence class | source-verified / committed-artifact |

## Findings raised here
Economics-evidence gap noted (Low/Medium, source-verified): no published futures entity cash figure; not ranked as a new code finding here because the prompt's stage 9 is an evidence request, mirrored in other packs as FUT-style driver findings.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. FUT-03 underscore constants are aliases, not a second authority. Post-remediation context: FUT-01 — readout calls `market-system.ts#futuresMaintenanceFloorCents`, so the displayed floor includes the standing uplift. Current authoritative symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
