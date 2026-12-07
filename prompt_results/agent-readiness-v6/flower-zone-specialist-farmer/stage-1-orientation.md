# Stage 1 — Orientation

Fixed setup: seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days, runtime **not re-probed**.

Goal: before planting, can the agent enumerate zone ids, acres, soil/quality state, current stands, and the next enabling tool?

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` registers `get_management_zones`, `get_zone_detail`, `get_field_status`, `scout_field` | source-verified |
| Reachable | Yes | `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase/state; `get_zone_detail` requires `zoneId` and validates it against the field | source-verified |
| Executed | Yes | `get_zone_detail` handler at `src/farmbench/tools/registry/observability.ts:1191-1343` reads zones by id | source-verified |
| Effective | Yes | returns soil/stand/prescription/progress rows for the requested zone | source-verified |
| Observable/recoverable | Yes | `ZONE_NOT_FOUND` when the id is unknown; `get_zone_alerts`-style alerts come from `buildZoneAlerts` | source-verified |
| Settled/durable | n/a (read-only) | read path does not mutate state | source-verified |
| Repeatable/economical | Yes | pure read; no cash effect | source-visible |

## Stage trace

- Tool/schema: `get_management_zones`, `get_zone_detail` (`zoneId` required; `fieldId` optional), `get_field_status`.
- Registration/availability: `TOOL_REGISTRY` → `availableToolsForState`; no flower-only gate.
- Handler: `src/farmbench/tools/registry/observability.ts:1206-1343`.
- Engine mutation: none (read-only).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `state.fields[].zones` / `managementZones`; zone shape validated by `src/farmbench/engine/field-zones.ts#assertFieldZones`.
- Observation/alert: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`.
- Ledger/NAV: n/a.

## Notes

Opening zones are materialized for every field (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`, described in `lat.md/crops.md`), so the agent can orient on zone ids without first creating them. Flower-specific state (`flowerCutting`, `flowerQuality`) is only visible once a flower stand exists; before planting the orientation is generic zone soil/stand data, which is sufficient to choose a zone and the next tool.

**Result: functional.**
