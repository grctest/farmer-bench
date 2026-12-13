# Stage 10 - Observation and alerts

**Stage question:** Do field status, auctions and the observation disclose flood risk, A ground, the next enabling tool and the deadline?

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
| Flood-risk advisory | same (~607-612) | source-verified | confirmed |
| Auction soil class/features | `src/farmbench/tools/registry/land-auctions.ts` (~225-260) | source-verified | confirmed |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | confirmed |
| Notice bounds | `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS` | source-verified | confirmed |
| Lease alerts | `src/farmbench/engine/observe-alerts.ts` | source-verified | confirmed |
| Zone briefing | `realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | confirmed |

## Trace

State → deadlines collected and bounded → status tools expose parcel features. Display falls back to the catalog parcel when the field lacks features, so the readout is correct even though field-side consumers are not (RB-01).
