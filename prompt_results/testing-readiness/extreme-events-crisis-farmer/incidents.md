# Incidents

Checks incident lifecycle, playbook discoverability, deadline charges and escalation.

## Documented intent
- `lat.md/runner-scripts.md#Emergency response playbooks`: open/respond/status with one unmitigated-loss charge per missed deadline.

## Current source
- `open_incident`, `respond_to_incident`, `get_incident_status` exist in `tools/registry/emergency-response.ts:22,46,84`; `INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`, `advanceIncidentsNight`, `incidentAlerts` in the engine. `[source-verified]`.
- `events.ts` calls `openIncident` and emits a deduped notice (`:565`). `[source-verified]`.
- `open_incident`/`respond_to_incident` now return `remainingActions`, `deadlineDay`, `lossPerDayCents` and `enablingTool` in tool data. `[source-verified]` (`emergency-response.ts:27,51,66–74`).

## Finding
- **EF-3 (partly fixed, Low):** tool data now exposes playbook steps/deadlines, but `buildObservation.deadlines` still carries no incident-deadline rows. `[source-verified]`.

## Resolved
- Earlier "event→incident handoff absent": **fixed**. `[source-verified]`

## Verdict
Incident engine and tool-data discoverability: **pass**. Observation surface: **minor gap**.
