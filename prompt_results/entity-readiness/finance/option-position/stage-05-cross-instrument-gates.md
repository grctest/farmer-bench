# Stage 5 — Cross-instrument gates — option position

Verdict: **Functional**. Covenant constants and lien sale guard are live for option cash flows and related sales. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| COVENANT_CHECK_DAY and thresholds | source-verified | `lender.ts` covenant constants | present |
| `lienSaleGuard` sale outlets | source-verified | 17 guarded call sites across 15 files | present |
| Insurance-maintained requirement | source-verified | `lender.ts:374-378` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, sale tools |
| Exact schema | canonical lender aliases admitted |
| Registration / availability | finance domain |
| Handler | covenant and lien checks from state |
| Engine mutation | breach markers |
| Scheduler/Night caller | lending-night covenant pass |
| Persisted state / invariants | application prefixes |
| Observation / alert | breach notices enabling `get_lender_status` |
| Ledger / NAV settlement | enforcement blocks sales/draws |
| Exact source symbols | `lienSaleGuard`, `COVENANT_CHECK_DAY` |
| Evidence class | source-verified |

## Findings raised here
None specific to options.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Post-remediation context: OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
