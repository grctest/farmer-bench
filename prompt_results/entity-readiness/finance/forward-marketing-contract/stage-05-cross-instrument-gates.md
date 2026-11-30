# Stage 5 — Cross-instrument gates — forward marketing contract

Verdict: **Functional**. Covenant and lien gates apply at contract settlement and sale outlets. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| COVENANT_CHECK_DAY / thresholds | source-verified | `lender.ts` | present |
| Lien guard at sale outlets | source-verified | 17 call sites | present |
| Insurance-maintained requirement | source-verified | `lender.ts:374-378` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, sale tools |
| Exact schema | canonical lender aliases |
| Registration / availability | finance domain |
| Handler | covenant/lien checks from state |
| Engine mutation | breach markers |
| Scheduler/Night caller | lending-night pass |
| Persisted state / invariants | applications prefixes |
| Observation / alert | breach notices |
| Ledger / NAV settlement | enforcement blocks settlement |
| Exact source symbols | `lienSaleGuard`, `COVENANT_CHECK_DAY` |
| Evidence class | source-verified |

## Findings raised here
None specific to forwards.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution. Post-remediation context: FWD-03 — `observe-alerts.ts#namedDeadlines` publishes next-year delivery with `get_contract_terms`. Current authoritative symbols: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
