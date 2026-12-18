# Stage 1 — Orientation

Question: does the agent see flood risk, incident status and at-risk equipment or cold stores?

## What works

- **source-verified** `get_incident_status` (`src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`, ~L114-135) returns every incident record plus `incidentAlerts(state)` and the farm-wide containment rate, with `enablingTool: respond_to_incident`.
- **source-verified** the observation tail merges incident alerts (`src/farmbench/engine/observe-views.ts#buildObservationTail`, `...incidentAlerts(state)` ~L5048) and lists active events as alerts (same file ~L4865-4911).
- **source-verified** `src/farmbench/engine/observe-views.ts#projectExternalities` (~L2130-2232) publishes incident rows with outstanding actions and per-action costs, the disaster-recovery view, `activeHazardCount`, and `floodProtected` counts for machines and structures.
- **source-verified** equipment/structure protection is readable: `floodSafe` per machine in `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts` ~L780), `floodProtected`/`floodProtectedThroughDay`/`floodProtectedYearIndex` per structure and infrastructure asset in the infrastructure observation (`observe-views.ts` ~L2830-2855), and storage `floodProtected` (`src/farmbench/engine/observe.ts#StorageObservation` ~L1881).
- **source-verified** `protect_flood_assets` is registered (`src/farmbench/tools/registry/infrastructure.ts` ~L845-950) and `FLOOD_ASSET_DAMAGE` notices map to it (`src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` ~L4448).

## Gaps

- No joined flood-exposure card: an active flood appears as a bare alert with no event id, no enabling tool and no link to the incident (`observe-views.ts` ~L4905-4911), while `floodProtected` is a count without ids and omits infrastructure assets (~L2222-2230).
- The flood watch/warning notice points at `scout_field`: `eventEnablingTool` takes the first affected system and flood lists `agronomy` before `scheduler` (`src/farmbench/engine/events.ts` ~L102-122; `src/farmbench/catalog/data/events/events.json` flood entry).
- `get_incident_status` returns raw incident records, so remaining actions exist only on the alert rows.
- The weather view has no flood-risk read: `projectWeatherView` publishes forecast, regime and work windows but nothing links heavy rain or saturated soil to flood probability.

## Fix

- `src/farmbench/engine/observe-views.ts#projectExternalities`: add a `floodExposure` block joining active flood events, open/escalated flood incidents, at-risk machines/structures/assets with ids, protected ids and enabling tools (`respond_to_incident`, `protect_flood_assets`).
- `src/farmbench/engine/events.ts#EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM`: add a flood-specific enabling tool (or reorder flood's affected systems) so a flood notice points at `protect_flood_assets`.
- `src/farmbench/tools/registry/emergency-response.ts`: include `remainingActions` per incident in `get_incident_status`.
