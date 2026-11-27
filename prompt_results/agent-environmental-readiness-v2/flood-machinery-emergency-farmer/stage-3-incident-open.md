# Stage 3 — Incident open

Question: does a flood open a real incident automatically?

## Design intent

`lat.md/environmental-systems.md#Waste handling` / `lat.md/compliance-trade.md` treat incidents as reportable obligations; `lat.md/events-markets.md#Events` wires events to the tick.

## What works (source-verified)

- `src/farmbench/engine/events.ts#createEventSystem` maps a triggered `flood` to incident kind `flood` (`:553-560`), dedupes a `NOTICE-INCIDENT-FLOOD_OPENED-<year>-<day>` (`:561-565`) and calls `openIncident(base, 'flood', clock, seed)` (`:565-580`). The notice names `respond_to_incident` as the action.
- `src/farmbench/engine/emergency-response.ts#openIncident` (`:265-315`) creates an `IncidentState` with status `open`, empty `actions`, `lossPosted: false`, a deterministic id from the seeded draw, a high-severity `INCIDENT_FLOOD` notice, and result data with `remainingActions`, `deadlineDay = clock.day + 2`, `lossPerDayCents = 22_000` and `enablingTool: 'respond_to_incident'` (`:306-313`).
- `MAX_INCIDENTS` and `MAX_INCIDENT_ACTIONS` bound records (`:274-276`, `:339-341`); idempotency is by the notice id (`:562-564`).
- `get_incident_status` is registered (`tools/registry/emergency-response.ts:84`), so the agent can read the opened incident.

## What is broken / missing for an AI agent

- `INCIDENT_FLOOD` and `INCIDENT_FLOOD_OPENED` are two separate notices for one open (`emergency-response.ts:288-295`; `events.ts:568-579`), so the briefing shows a duplicate-looking pair without a shared id.
- `openIncident` records no location: a flood incident has no `fieldId`, so an agent cannot tell which field or structure is at risk from the incident itself (only `applyFloodAssetExposure` touches all unprotected assets at night).

## How to fix

- Use one notice with a `source: 'event'` field and add an optional `atRiskFieldIds` / `atRiskAssetIds` to `IncidentState` and its result data.
