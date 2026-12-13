# Stage 10 - Observation and alerts

**Stage question:** Do status, auctions and the observation disclose the program_eligible flag and conservation use, the next enabling tool and the deadline?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Field status shows program_eligible meaning | `src/farmbench/tools/registry/observability.ts` (~614-618) | source-verified | confirmed |
| Auction shows program_eligible | `src/farmbench/tools/registry/land-auctions.ts` (~250-252) | source-verified | confirmed |
| CRP rental deadline alert | `src/farmbench/engine/observe-alerts.ts` (~935-936: `crp:rental` with `crpPaymentDay`, enabling `enroll_crp`) | source-verified | confirmed |
| Acreage-report deadline alert | `FSA_ACREAGE_REPORT_DEADLINE_DAY` (137) surfaces in programs/observe | source-verified | confirmed |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | confirmed |
| Notice bounds | `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS` | source-verified | confirmed |

## Trace

State → deadlines (CRP rental day, FSA acreage report, rent, notice) bounded → status tools. The agent can see the program flag and the payment day before it passes.
