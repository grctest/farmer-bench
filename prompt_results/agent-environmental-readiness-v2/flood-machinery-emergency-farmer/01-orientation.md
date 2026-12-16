# Stage 1 — Orientation

Question: does the agent see flood risk, incident status and at-risk equipment or cold stores?

## What works

- **source-verified** `get_incident_status` (registered by
  `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`) reads
  `extendedSystems.incidents`: id, kind, status, opened day, actions done, deadline and loss
  state; `incidentAlerts` feeds the observation tail.
- **source-verified** `get_power_status`, `get_machinery_status` and storage/enterprise reads
  expose the machines, structures and cold-store flags that a flood can damage.
- **source-verified** flood events are visible through `get_active_events` (event id,
  severity, window) because `createEventSystem` persists them on `state.events`.

## Gaps

- There is no single "flood exposure" card joining the active flood, the open incident, the
  structures flagged `coldStore`, and the machines in low-lying fields.
- `floodProtected`/`floodProtectedThroughDay` are persisted but not projected to the agent.

## Fix

- `src/farmbench/engine/observe-views.ts`: add a flood exposure block joining
  `events[flood]`, open flood incidents, `structure.coldStore`, `structure.floodProtected`
  and machines by field.
