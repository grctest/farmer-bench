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
