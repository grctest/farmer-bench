# Stage 10 — Observation and alerts

## Verdict

**Partially functional.** All named readers exist, are bounded and disclose the next enabling
tool and deadline. The gap is coverage: `get_field_status` does not publish the microclimate, and
the per-zone soil water that `buildObservation` reads comes from an undeclared property.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Field status zone rows | `observability.ts#getFieldStatus` | source-verified | `zoneCount`, `zones[]`, `include_zones` default true; cursor pages at 25 |
| Zone detail | `observability.ts#getZoneDetail` | source-verified | reads `field.zones ?? field.managementZones`, pages at 25 |
| Land auctions | `registry/land-auctions.ts` | source-verified | publishes `soilClass`, `parcelFeatures` |
| Observation zones | `observe.ts#buildObservation` (`:6163`) | source-verified | per-field `zones[]` with weight share, stand, `status`, `history`, `soilWaterMm` (undeclared) |
| Notice cap | `observe-views.ts#MAX_OBSERVED_NOTICES` | source-verified | `100`; kept-priority + passive fill |
| Near-term deadline window | `observe-views.ts#NEAR_TERM_DEADLINE_DAYS` | source-verified | `3` |
| Zone briefing alerts | `realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | called by `observe-views.ts:7597`; flattens `buildZoneAlerts` cause chains |
| Lease notice alerts | `observe-alerts.ts` | source-verified | `lease_notice` → `give_lease_notice`; `lease_renewal` → `get_lease_status` |
| Wake/interrupt | `realism/zone-observation.ts#shouldWakeEarlyForAlerts`, `#quietDayHint` | source-verified | critical zone alert wakes a sleeping agent |
| Microclimate readout | `observability.ts#getFieldMicroclimate` | source-verified | separate tool; not in `get_field_status` |

## End-to-end trace

- **Public tools / actions / schemas** — `get_field_status`, `get_fields`, `get_zone_detail`,
  `get_management_zones`, `get_land_auctions`, `get_field_microclimate`, `get_notices`,
  `get_observation`.
- **Registration and availability predicate** — all read-only, phase `*`, no prerequisite; they
  survive `isAgentAdmitted` and are exported in `exportToolSchemas`.
- **Handler** — reads persisted state; the observation builder merges fields, zones, deadlines
  and alerts.
- **Engine mutation** — none; read-only.
- **Scheduler / Night caller** — the observation builder runs at each phase boundary; alerts are
  recomputed from state rather than cached.
- **Persisted state and invariants** — reads `field.zones`, `field.zoneSoils`,
  `field.zoneHistories`, `workOrders`, `leases.agreements`, `obligations`, `scheduled`.
- **Observation / alert** — `get_field_status` and `buildObservation` both disclose the 1..6 zone
  model; `zoneBriefingAlerts` returns cause chains, `requires`, `enablingTool` and severity
  mapping (`critical`→critical, `warn`→medium, else low).
- **Ledger / NAV settlement** — none; observation is read-only.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | pass — observations read persisted truth, not caller labels |
| Observable | partial — microclimate absent from `get_field_status`; zone water from undeclared field |
| Settled / durable | pass |
| Repeatable / economical | not re-probed |

## Findings

- **F-04** (Medium) — `buildObservation` reads `zone.soilWaterMm`, which `ZoneState` does not
  declare and `zoneSoils` does not feed; per-zone water is effectively invisible unless an
  irrigation commit wrote the ad-hoc property.
- **F-07** (Low) — `get_field_status` omits the microclimate profile that `get_field_microclimate`
  publishes.
- **F-09** (Low) — `zoneBriefingAlerts` does not carry zone soil/spray/rate advisories.

