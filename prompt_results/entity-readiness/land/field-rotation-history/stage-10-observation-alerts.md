# Stage 10 - Observation and alerts

**Stage question:** Do the status and observation surfaces disclose the bounded four-season memory, the next enabling tool and the deadline, with no hidden notice?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Field status publishes rotation pathogen pressure and related readouts | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (690-698) | source-verified | confirmed |
| Diversity advisory carries seasons, distinct crops, index and basis | `src/farmbench/engine/field-history.ts#rotationDiversityAdvisory` (231-250) | source-verified | confirmed |
| Lease notice/renewal deadlines are observed with enabling tools | `src/farmbench/engine/observe-alerts.ts` (705-725) | source-verified | confirmed |
| Auction readouts publish soil class and reserve | `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` (132-301) | source-verified | confirmed |
| Notice cap 100, near-term horizon 3 days | `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (31), `#NEAR_TERM_DEADLINE_DAYS` (34) | source-verified | confirmed |
| Zone briefings reach observation | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58) | source-verified | confirmed |

## Trace

`get_field_status` → rotation pressure; `buildObservation` → notices/alerts (capped) → agent sees deadlines with enabling tools.

## Gaps

- None source-verified.
