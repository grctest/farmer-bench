# Stage 10 - Observation and alerts

**Stage question:** Do `get_field_status`, `get_land_auctions`, `buildObservation`, the notice caps and near-term deadlines disclose dads's price, B+ soil, the next enabling tool and the lease deadline, with no hidden notice?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass (with DP-04/DP-05 label caveats) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `get_field_status` publishes soil class, texture, nutrients, trafficability, drainage, erosion and optional zone rows | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (497-505, 590-714) | source-verified | confirmed |
| `get_land_auctions` publishes soil class, reserve, engine quote, neighbour preview, window and days-to-close | `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` (132-301) | source-verified | confirmed |
| Observation carries land auction lots with reserve and book, and lease notice/renewal deadlines with enabling tools | `src/farmbench/engine/observe.ts#SalesObservation` (auctions, 1980-2005); `src/farmbench/engine/observe-alerts.ts` (705-725) | source-verified | confirmed |
| Near-term deadlines use a 3-day horizon; notices are capped at 100 | `src/farmbench/engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS` (34), `#MAX_OBSERVED_NOTICES` (31) | source-verified | confirmed |
| Zone briefing alerts and cause chains reach observation | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58); `observe-views.ts` (4384) | source-verified | confirmed |
| A missed lease notice is observable (notice status, recurrence day) | `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` (222-270); `#LEASE_RENEWAL` notice (`lease-engine.ts` 1683-1702) | source-verified | confirmed |
| The sale lot's `engineReserveCentsPerAcre` is not the gate but is unlabelled | `#get_land_auctions` (182-260) | source-verified | **DP-05** |
| Per-acre auction fields carry different units in preview vs bid response | `#get_land_auctions` (261-272); `#bid_on_land_auction` (577-579) | source-verified | **DP-04** |

## Trace

Morning observation → `buildObservation` → sales.auctions.land rows (opening, reserve, book) + alerts (lease notice day 185, renewal, rent days 1/215, zone stress) → capped at 100. `get_field_status` for the held dads field → per-field row. `get_land_auctions` before holding → the dads sale lot.

## Gaps

- **DP-04/DP-05:** the auction readout is complete but the per-acre labels and the unlabelled rent-based engine quote can mislead.
