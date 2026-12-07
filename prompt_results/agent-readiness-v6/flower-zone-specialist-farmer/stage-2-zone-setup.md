# Stage 2 — Zone setup

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `createFieldZones` (or plan/sample builders), with `FIELD_ZONES_MIN`/`MAX`, `ZONE_ACRES_TOLERANCE`, unique ids and `zoneAcresTotal` checked against the parent field.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `createFieldZones` reaches the `create_field_zones` tool through `src/farmbench/tools/registry/advanced-systems.ts:2221` | source-verified |
| Reachable | Yes | tool is provider-visible in `TOOL_REGISTRY`; no flower-only prerequisite | source-verified |
| Executed | Yes | `src/farmbench/engine/field-zones.ts:465` is the single atomic writer for `zones`, `zoneSoils`, `zoneHistories` | source-verified |
| Effective | Yes | bounds enforced by `FIELD_ZONES_MIN` (1), `FIELD_ZONES_MAX` (6), `ZONE_ACRES_TOLERANCE` (0.01), `assertFieldZones` | source-verified |
| Observable/recoverable | Yes | rejection throws a typed `TypeError` naming the field/zone; no partial write | source-verified |
| Settled/durable | Yes | atomic write, validated by the invariant hub | source-verified |
| Repeatable/economical | Yes | idempotent plan replacement; no cash charge for zone creation | source-verified |

## Stage trace

- Tool/schema: `create_field_zones` (plan input); `buildFieldZonesFromSamples` is the sampled alternative documented in `lat.md/spatial-realism.md`.
- Registration/availability: `TOOL_REGISTRY`; `availableToolsForState` phase/state filter only.
- Handler: `src/farmbench/tools/registry/advanced-systems.ts:2221` → `createFieldZones`.
- Engine mutation: replaces `zones`, `zoneSoils`, `zoneHistories` on the field.
- Scheduler/Night caller: n/a (synchronous).
- Persisted state/invariants: `assertFieldZones` (`src/farmbench/engine/field-zones.ts:72`) checks unique ids, finite acres, 0..100 progress, and `acres <= fieldAcres + ZONE_ACRES_TOLERANCE` (line 166).
- Observation/alert: zone rows surface through `get_management_zones`/`get_zone_detail`.
- Ledger/NAV: no posting; zones are metadata over existing land.

## Notes

`zoneAcresTotal` (`src/farmbench/engine/field-zones.ts:45`) is the shared acreage authority used by the loader and invariants. This stage is not flower-specific but is a prerequisite for every later zone cut.

**Result: functional.**
