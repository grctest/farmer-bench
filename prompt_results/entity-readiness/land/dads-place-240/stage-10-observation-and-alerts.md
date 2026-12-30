# Stage 10 — Observation and alerts

**Verdict: Partially functional (source-derived; runtime not re-probed).**
`buildObservation` publishes alerts (priority-capped at 100), deadlines within 3 days, notices, asset-sale quotes and zone alerts. The lease notice/renewal deadlines are on the named-deadline wall with `give_lease_notice` / `get_lease_status` enabling tools. `get_field_status` and `get_land_auctions` disclose B+ soil, tile drainage and the 790,000¢/ac sale reserve. The gaps: no field-level parcel price readout (DP-11), a post-185 lease shows an already-overdue deadline (DP-03), and the sale-lot engine reserve is mislabelled (DP-09).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `buildObservation` / `buildObservationTail` | `engine/observe.ts:5509`; `observe-views.ts:7459` | source-verified |
| `MAX_OBSERVED_NOTICES = 100`, priority for pond notices, passive tail | `observe-views.ts:138,7760-7795` | source-verified |
| `NEAR_TERM_DEADLINE_DAYS = 3` filter for obligations/scheduled; named deadlines horizon | `observe-views.ts:141,7672` | source-verified |
| Lease notice and renewal named deadlines with `give_lease_notice`/`get_lease_status` | `observe-alerts.ts:780,984-1000` | source-verified |
| `zoneBriefingAlerts` folded into the alert fan-in | `observe-views.ts:7597` | source-verified |
| `assetSales.parcels` publishes owned quote/basis/netCash with `sell_land` | `observe-views.ts:2760-2795` | source-verified |
| `get_field_status` publishes `soilClass`, trafficability, drainage, weedRisk, water budget, microclimate-derived reads | `tools/registry/observability.ts:504-720` | source-verified |
| `get_land_auctions` publishes `soilClass`, reserve, neighbour preview, window code, `daysUntilClose` | `land-auctions.ts:148-320` | source-verified |
| `get_field_status` omits parcel quote/market value | `observability.ts:600-720` | source-verified (DP-11) |
| Lease created after day 185 publishes an overdue notice deadline in the current year | `observe-alerts.ts:984` | source-verified (DP-03) |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `get_observation` (observe), `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_drainage_risk`, `get_field_microclimate` |
| Handler | `observe.ts#buildObservation`, `observe-views.ts#buildObservationTail`, registry readers |
| Engine mutation | read-only projection of persisted state; no writes |
| Night/scheduler caller | observation built each round/phase from post-tick state |
| Persisted state | projections over `land.parcels`, `leases.agreements`, `landAuctions.lots`, `fields`, `scheduled`, `notices` |
| Observation | alerts (incl. zone briefing), deadlines, notices, `cashFlow`, `assetSales`, `infrastructure` watch |
| Ledger/NAV | read-only; `observation` reconciles to `computeNav` |
| Invariants | observation reads state validated by `assertStateInvariants` on tick |

## Findings

- **DP-11 (Low)** — the parcel acquisition quote/market value is not on `get_field_status`.
- **DP-03 (Medium)** — a post-185 lease publishes an already-overdue day-185 notice deadline.
- **DP-09 (Low)** — sale-lot `engineReserveCentsPerAcre` is a rent figure the sale gate ignores.

