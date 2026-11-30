# Stage 5 — Cross-instrument gates — futures position

Verdict: **Functional**. Covenant thresholds and lien sale guards apply to futures-related sales and cash flows. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `COVENANT_CHECK_DAY = 306`, thresholds | source-verified | `lender.ts` covenant constants | present |
| Lien guard on sale outlets | source-verified | 17 guarded call sites | present |
| Insurance-maintained requirement | source-verified | `lender.ts:374-378` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, sale tools |
| Exact schema | canonical lender aliases |
| Registration / availability | finance domain |
| Handler | covenant and lien checks |
| Engine mutation | breach markers |
| Scheduler/Night caller | lending-night pass |
| Persisted state / invariants | applications prefixes |
| Observation / alert | breach notices |
| Ledger / NAV settlement | enforcement blocks sales |
| Exact source symbols | `lienSaleGuard`, `COVENANT_CHECK_DAY` |
| Evidence class | source-verified |

## Findings raised here
None specific to futures.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. FUT-03 underscore constants are aliases, not a second authority. Post-remediation context: FUT-01 — readout calls `market-system.ts#futuresMaintenanceFloorCents`, so the displayed floor includes the standing uplift. Current authoritative symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
