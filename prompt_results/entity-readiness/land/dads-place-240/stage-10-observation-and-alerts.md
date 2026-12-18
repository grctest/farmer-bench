# Stage 10 — Observation and alerts (`dads_place_240`)

**Claim audited**: `get_field_status`, `get_land_auctions`, `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`, lease-notice alerts and `zoneBriefingAlerts` disclose high price, B+ soil and expansion value plus the next enabling tool and deadline; hidden notices/deadlines are findings.

**Stage verdict**: **Fully functional**.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Observation builder | `observe.ts#buildObservation`, `observe.ts#v6ObservationViews` | source-verified | Pass |
| Notice / deadline caps | `observe-views.ts#MAX_OBSERVED_NOTICES = 100`, `#NEAR_TERM_DEADLINE_DAYS = 3`; prompt floor selects 8 alerts / 8 deadlines / 25 notices (`providers/prompt.ts#selectPromptAlerts`, `#truncatePromptToFloor`) | source-verified | Pass |
| Lease deadlines | `observe-alerts.ts#namedDeadlines` publishes `lease:{id}:notice` (enabling `give_lease_notice`) and `lease:{id}:renewal` (enabling `get_lease_status`) | source-verified | Pass |
| Zone alerts | `realism/zone-observation.ts#zoneBriefingAlerts` called in `observe-views.ts#...` (line 5034) | source-verified | Pass |
| Price / soil / expansion disclosure | `get_land_auctions` (reserve, engine reserve, soil class), `get_field_status` (soil class/chemistry), `get_nav_breakdown` (land bucket) | source-verified | Pass |
| Enabling-tool integrity | `enabling-tool-integrity.ts#validateRegisteredToolReference`, `observe-alerts.ts#noticeEnablingTool` normalize hints against provider-visible names | source-verified | Pass |

## Full trace

- **Public tools / actions**: `get_observation`, `get_field_status`, `get_land_auctions`, `get_notices`, `get_work_orders`, `get_lease_status`, `get_nav_breakdown`.
- **Registration / availability**: all registered once, non-placeholder, phase `*` (grounding in any window).
- **Handler → observation**: `buildObservation` aggregates fields, work orders, alerts, deadlines, notices, opportunities and NAV; notice volume capped by a single actionable-first slice from `MAX_OBSERVED_NOTICES`; published ids fully sorted and `noticeCount`/`noticesDropped` consistent.
- **Scheduler / Night**: Night notices with deadlines are mirrored into scheduled rows (`value-added-processing.ts#recordNightNotice`) and projected by `observe-alerts.ts#scheduledDeadline`.
- **Persisted state / invariants**: observations are read-only; `assertRegisteredToolsInstalled` fails closed on bad tool references after registry install.
- **Ledger / NAV**: no posting; advisory slices labelled `advisory-projection`/`advisory-forecast` with `settlementInput: false` and ids disjoint from `settlementBasis.persistedIds`.
- **Evidence class**: source-verified.

## Notes

- No hidden notice or unreachable deadline was found for dads-specific state: auction window (`daysUntilClose`, `windowCode`), lease notice (day 185), renewal and renegotiation expiry (14 days) all surface with enabling tools.
- `get_field_status` alone does not print the parcel purchase price; the price/expansion signal is in `get_land_auctions` and, post-purchase, `get_nav_breakdown`. This is adequate disclosure across the read surface, not a hidden-state defect.
