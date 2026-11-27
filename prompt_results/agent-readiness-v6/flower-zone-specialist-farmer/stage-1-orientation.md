# Stage 1 — Orientation (flower-zone specialist)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, `get_field_status`: can the agent enumerate zone ids, acres, soil/quality state, current stands, and the next enabling tool before any zone is planted?

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/advanced-systems.ts:1679` (`get_management_zones`); `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536` (`get_zone_detail:1041`, `get_zone_alerts:1293`) | source-verified | Zone reads registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `zone_id`/`field_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Read path. |
| Handler | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Zone alerts/opportunities published. |
| Engine mutation | none (read-only) | source-verified | — |
| Scheduler / Night caller | not applicable | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/field-zones.ts#assertFieldZones:68`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Zone bounds validated. |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717` | source-verified | Domain alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78` | source-verified | No per-zone flower NAV line. |
| Zone identity | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN:27`, `#FIELD_ZONES_MAX:30`, `#zoneAcresTotal:41` | source-verified | Zone id/acre discovery works. |

## Positive path

Zone orientation is live: `get_management_zones:1679`, `get_zone_detail:1041` and `get_zone_alerts:1293` read zone ids, acres, soil/quality state and alerts; `buildZoneAlerts:484` and `buildObservation:2280` publish them with opportunities; `assertFieldZones:68` bounds the records. An agent can orient on an existing zoned field.

## Negative / guard path

There is no flower stand to orient on: no flower crop id (`schemas.ts:43-59`), no flower zone cut state, and no per-zone flower opportunity in `buildObservation:2280`. Zone status reports soil/acres but no stem unit or cut count for a bloom crop.

## Findings

- **FZ-01 (Critical):** no flower crop id for zone planting — see [findings-and-fixes.md](findings-and-fixes.md).
- **FZ-07 (Medium):** no flower/next-tool line in zone status.
