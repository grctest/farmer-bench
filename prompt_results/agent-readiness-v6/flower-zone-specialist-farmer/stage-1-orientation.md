# Stage 1 — Orientation — flower-zone specialist

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard` (zones require `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, `get_field_status` | `tools/registry/observability.ts#observabilityToolEntries`, `engine/zone-observability.ts#buildZoneAlerts` | single registrations; generic stand/alerts | source-verified |
| Reachable | zone ids/acres | `engine/field-zones.ts#zoneAcresTotal`, `#assertFieldZones` | zone ids/acres persisted under `realism_v1` | source-verified |
| Observable | flower cut count / grade / vase life | `engine/zone-observability.ts#buildZoneAlerts` | no flower-specific line (ZO-05) | source-verified |

## Trace

- **Exposed / reachable:** zone enumeration works under `realism_v1`; under `standard` the surface is absent (ZO-04).
- **Executed:** dispatcher gating source-verified only.
- **Effective:** zone state is state-derived.
- **Observable:** no flower cut-count readout.
- **Settled / repeatable:** n/a to a read stage.

## Gaps

- ZO-04 (High) ruleset gating; ZO-05 (Medium) missing flower zone alerts.

## Verdict rationale

Generic zone orientation exists; flower-specific observation is absent and the surface is opt-in.
