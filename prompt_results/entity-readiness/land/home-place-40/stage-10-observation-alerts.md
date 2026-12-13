# Stage 10 - Observation and alerts

**Stage question:** Do field status, land auctions and the observation disclose the yard/shed/hopper configuration, the next enabling tool and the deadline?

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
| Field status shows parcel features | `src/farmbench/tools/registry/observability.ts` (~542, ~603-620) | source-verified | confirmed |
| Auction list shows soil class and features | `src/farmbench/tools/registry/land-auctions.ts` (~225-260) | source-verified | confirmed |
| Observation builder | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | confirmed |
| Bounded notices | `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS` | source-verified | confirmed |
| Lease notice alerts | `src/farmbench/engine/observe-alerts.ts` (lease deadline block) | source-verified | confirmed |
| Zone briefing alerts | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | confirmed |
| Notice-day deadline is visible before it passes | `get_lease_status` + observation deadlines | source-verified | confirmed |

## Trace

State → `buildObservation` collects deadlines (rent, notice, CRP, renegotiation) up to `MAX_OBSERVED_NOTICES` within `NEAR_TERM_DEADLINE_DAYS` → `get_field_status`/`get_lease_status`/`get_land_auctions` expose details. The home place's yard features are reported on the field record.
