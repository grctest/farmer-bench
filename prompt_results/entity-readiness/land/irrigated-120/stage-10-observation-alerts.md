# Stage 10 - Observation and alerts

**Stage question:** Do status, auctions and the observation disclose the A+ class and pivot feature, the next enabling tool and the deadline?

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
| Field status features | `src/farmbench/tools/registry/observability.ts` (~542, ~603-620) | source-verified | confirmed |
| Status prefers catalog features | same (`catalogParcel?.features ?? field.parcelFeatures`) | source-verified | confirmed |
| Auction features | `src/farmbench/tools/registry/land-auctions.ts` (~225-260) | source-verified | confirmed |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | confirmed |
| Deadline bounds | `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS` | source-verified | confirmed |
| Lease alerts | `src/farmbench/engine/observe-alerts.ts` | source-verified | confirmed |
| Zone briefing | `realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | confirmed |

## Trace

State → bounded deadlines → status tools. Because status falls back to the catalog, an agent can *see* the pivot even when field-side engine consumers cannot use it (IR-01) - the display masks the defect.
