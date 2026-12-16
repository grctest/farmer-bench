# Stage 1 — Orientation

**Verdict: fully functional.** Zone ids, acres, soil/quality state, stands and enabling tools are enumerable before any zone is planted.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, `get_field_status` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | zone reads from `field.zones`/`zoneHistories`/`zoneSpray`; `buildZoneAlerts` (`zone-observability.ts`) | source-verified |
| Effective | pass | acres, soil, stand, cut count, flower grade and vase life are exposed (ZO-05 resolved, `zone-observability.ts:491-493,624-644`) | source-verified |
| Observable | pass | alerts name enabling tools | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, `get_field_status`.
- Engine read: `field.zones`, `zoneHistories`, `zoneSpray`, `buildZoneAlerts` (`zone-observability.ts`).
- Persisted state: zones, per-zone stands, cut counters, lots.
- Observation: flower-specific zone alert line ("Zone X has N flower cut(s); grade ..., vase life ... days").
- Ledger/NAV: none.

## Notes

Zone enumeration is complete and the flower-specific alert is present, so the agent can see per-zone state before acting.
