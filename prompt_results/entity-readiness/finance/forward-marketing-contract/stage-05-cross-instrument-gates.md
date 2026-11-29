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
