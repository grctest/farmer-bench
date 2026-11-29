# Stage 09 — Interaction with the enterprise — Irrigation pivot

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `irrigate_run` changes field water balance consumed by `waterStressFactor`/yield | `water-rights.ts`; `crop-operations.ts` water-stress path | source-verified |
| Gated by field capacity/wilting point, not free | `water-rights.ts#irrigationWindowAdvice`; `field-work-irrigation-gates.ts` | source-verified |
| `hire_contractor` fallback when pivot out of service | `hire-contractor.ts` | source-verified |
| No yield benefit from an irrigation order that never ran | `scheduler/index.ts` completion path | source-verified |

## Complete trace
- **Public tool/action:** irrigation activation, `hire_contractor`, field reads.
- **Registration/availability:** shared irrigation gates (`field-work-irrigation-gates.ts`).
- **Handler:** activation validates water right/well capacity and field window.
- **Engine mutation:** field water balance persists; yield response consumes it.
- **Scheduler/Night:** water-stress/yield settlement at harvest.
- **Persisted state/invariants:** field water state persists.
- **Observation/alert:** irrigation window advisory observable.
- **Ledger/NAV:** pumping expense from persisted order.
- **Evidence class:** source-verified.
