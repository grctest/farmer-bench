# Stage 10 — Observation and alerts

## Scope

Verify `get_field_status`, `get_land_auctions`, `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`, lease-notice alerts and `zoneBriefingAlerts` disclose flood-risk flag, A ground, next enabling tool and deadlines.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Field read | `get_field_status` exposes `soilClass`, `parcelFeatures`, `floodRisk` + note, `trafficabilityReason`, `soil`, `drainage`, water budget, weeds, zones | `tools/registry/observability.ts` line 504 | source-verified |
| Auction read | `get_land_auctions` exposes `soilClass`, `parcelFeatures`, `floodRisk`, `engineReserveCentsPerAcre`, `reserveCentsPerAcre`, `topNeighbour*`, window status/days | `tools/registry/land-auctions.ts` line 148 | source-verified |
| Observation cap | `MAX_OBSERVED_NOTICES = 100`, `NEAR_TERM_DEADLINE_DAYS = 3` | `engine/observe-views.ts` lines 138, 141 | source-verified |
| Observation build | `buildObservation` composes context + tail; view includes field status, alerts and deadlines | `engine/observe.ts#buildObservation` (line 5509) | source-verified |
| Lease deadlines | deadline wall pushes `lease_notice` (enabling `give_lease_notice`) and `lease_renewal` (enabling `get_lease_status`) for active leases | `engine/observe-alerts.ts` lines 983–1000 | source-verified |
| Zone alerts | `zoneBriefingAlerts` flattened into observation alerts with cause chains and enabling tools | `engine/observe-views.ts` line 7597; `engine/realism/zone-observation.ts#zoneBriefingAlerts` | source-verified |
| Flood-risk advisory | `fieldDecisionProjection` produces water-service block and `nextRejectionCode`; flood feature is read from field state (not catalog) in this path | `engine/observe-alerts.ts` lines 4220–4280 | source-verified |

## Trace

- **Public tools**: `get_field_status`, `get_land_auctions`, `get_drainage_status`, `get_field_microclimate`, `get_lease_status`.
- **Availability**: observe/leases domains; phase `*` for reads.
- **Handler → mutation**: read-only.
- **Observation**: `buildObservation` returns the state-derived field/parcel block plus the bounded alert fan-in (capped at 100 by priority); deadlines within 3 days are near-term.
- **Enabling tools**: alert entries name their enabling tools (`give_lease_notice`, `get_lease_status`, `scout_field`, `get_drainage_risk`, `repair_tile`, etc.).
- **Deadline loss**: missing the day-185 notice auto-renews with an uplift and a notice; a pending renegotiation has a 14-day deadline (`RENT_RENEGOTIATION_EXPIRY_DAYS`).
- **Flood risk disclosure**: exposed by both reads; but note the observation's `fieldDecisionProjection` reads `field.parcelFeatures` which is absent on acquired fields (RB-01). Also `get_field_status` masks this via catalog fallback.

## Status

**Partial pass (observation is complete only after acquisition details are visible).** Reads disclose flood risk, soil class, deadlines and enabling tools. The acquired field's state-level feature gap (RB-01) means some state-derived observations (`waterService` feasibility/setbacks) degrade after purchase. Runtime not re-probed.
