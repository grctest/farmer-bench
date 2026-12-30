# Stage 10 — Observation and alerts

**Verdict: Partially functional (source-derived; runtime not re-probed).**
Feature disclosure and the observation caps are live. The lease-notice deadline is not surfaced by observation, alerts or the obligations wall; the agent can only find it by calling `get_lease_status`.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `get_field_status` publishes parcel features, soil class, drainage, water budget, history, zones | `src/farmbench/tools/registry/observability.ts:504-1220`; features fall back to catalog at `543-546`, emitted `633-647` | source-verified |
| `get_land_auctions` publishes features + soil class | `registry/land-auctions.ts:255-280` | source-verified |
| `buildObservation` composes alert/deadline/notice slices | `src/farmbench/engine/observe.ts:5509`; `observe-views.ts:7459-7795` | source-verified |
| `MAX_OBSERVED_NOTICES = 100`, `NEAR_TERM_DEADLINE_DAYS = 3` | `observe-views.ts:138-141`; applied `7691,7788-7792` | source-verified |
| `zoneBriefingAlerts` included in observation alerts | `observe-views.ts:7597-7603` | source-verified |
| Lease-notice deadline exposed in observation/deadlines | No lease notice or `noticeMissed`/`noticeRequiredDay` read exists in `observe.ts`/`observe-views.ts`; only `get_lease_status` returns it (`leases.ts:2275-2284`) | source-verified |
| Lease rent in upcoming obligations | `finance/obligations-night.ts:219-252` emits `lease_rent` items (payment days 1, 215), not the day-185 notice | source-verified |
| Home place starting features observable | `get_field_status` and `get_land_auctions` both return `['home_yard','shed','hopper']` | source-verified |
| Next enabling tool definitions | `get_drainage_status` returns `install_tile`/`repair_tile`; `get_lease_status` returns notice info; `get_land_auctions` lot points to `bid_on_land_auction`; no lease-notice enabling tool hint in observation | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public reads | `get_observation`, `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_notices`, `get_upcoming_obligations`, `get_zone_alerts` |
| Engine builders | `buildObservation`, `buildObservationTail`, `zoneBriefingAlerts`, `upcomingObligationItems` |
| Persisted state read | fields, parcels, leases, landAuctions, scheduled, programsState |
| Limits | notices capped at 100; deadlines shown near-term within 3 days; prompt alert slices capped separately |
| Observation | `observation.alerts`, `observation.deadlines`, `observation.notices`, field status rows, auction rows |
| Ledger/NAV | Read-only; no settlement |

## Findings

- **HP-05 (Medium): lease-notice deadline is invisible to observation.** `get_lease_status` publishes `noticeRequiredDay` and `noticeMissed`, but `buildObservation`'s alert/deadline wall never emits the day-185 notice deadline or the renegotiation action, and the obligations wall only shows rent payments. An agent that does not call `get_lease_status` will silently hit the deadline. Fix: add a lease-notice deadline/missed alert in `observe-views.ts` with `enablingTool: 'give_lease_notice'` and, when missed, `'request_rent_renegotiation'`; include it in the near-term filter. Regression: on day 182 with no notice, `observation.deadlines` must include the day-185 lease notice and the enabling tool; a filed notice clears the alert.
- **HP-17 (Low): the `home_yard`/`shed`/`hopper` observation is descriptive only.** They are surfaced as `parcelFeatures` but no `enablingTool` links them to a yard/hopper improvement, and `shed`/`hopper` have no live effect (see stage 1). Fix: add per-feature enabling hints or remove the implied capability. Regression: a feature-driven action must appear for a parcel that carries it.
