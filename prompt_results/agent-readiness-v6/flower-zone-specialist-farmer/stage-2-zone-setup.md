# Stage 2 — Zone setup (flower-zone specialist)

**Stage verdict:** Fully functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `createFieldZones` or `buildFieldZonesFromPlan`/`buildFieldZonesFromSamples`; `FIELD_ZONES_MIN`/`FIELD_ZONES_MAX`, `ZONE_ACRES_TOLERANCE`, unique ids, and `zoneAcresTotal` against the parent field.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/advanced-systems.ts:1679` (`manage_zones`-family setup action); `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536` | source-verified | Zone setup registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `field_id`/`zone_count` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Count/acre validation. |
| Handler | `src/farmbench/engine/field-zones.ts#createFieldZones:461` | source-verified | Creates unique zone ids. |
| Engine mutation | `src/farmbench/engine/field-zones.ts#zoneAcresTotal:41`, `#fieldZonesYieldFactor:170` | source-verified | Per-zone acreage and yield factor persisted. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Zone state survives ticks. |
| Persisted state / invariants | `src/farmbench/engine/field-zones.ts#assertFieldZones:68`, `FIELD_ZONES_MIN:27`, `FIELD_ZONES_MAX:30`, `ZONE_ACRES_TOLERANCE:36` | source-verified | 1–6 zones, acreage tolerance, unique ids enforced. |
| Observation | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484` | source-verified | Zone alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Generic zone value in NAV. |

## Positive path

Zone setup is complete and bounded: `createFieldZones:461` mint unique ids, `zoneAcresTotal:41` sums against the parent field within `ZONE_ACRES_TOLERANCE:36`, the count is bounded by `FIELD_ZONES_MIN:27`/`FIELD_ZONES_MAX:30`, and `assertFieldZones:68` fails invalid state fast. `fieldZonesYieldFactor:170` persists a per-zone yield factor.

## Negative / guard path

Out-of-range zone counts and acreage that exceeds tolerance are rejected by `assertFieldZones:68` with specific bounds; reads are non-destructive. There is no flower-specific zone profile, but zone setup itself does not depend on a crop id, so this stage is fully functional for the persona's infrastructure.

## Findings

- No stage-unique source-verified finding; flower-specific gaps begin at Stage 3.
