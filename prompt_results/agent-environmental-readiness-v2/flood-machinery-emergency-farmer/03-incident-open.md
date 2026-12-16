# Stage 3 — Incident open

Question: does a flood open a real incident automatically?

## What works

- **source-verified** `src/farmbench/engine/events.ts` maps a triggered `flood` event to
  `incidentKind: 'flood'` and calls `openIncident(base, 'flood', clock, seed, {...})`, then
  appends one `INCIDENT_FLOOD_OPENED` handoff notice naming `respond_to_incident`.
- **source-verified** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.flood`
  is `{lossPerDayCents: 22_000, deadlineDays: 2, actions: [move_machinery 3,500c, sandbag
  2,500c, pump 3,000c]}`, and `openIncident` derives the id from a seeded draw and refuses at
  `MAX_INCIDENTS` (12).
- **source-verified** flood-related `ny` guards exist: the incident opens once per event
  because the handoff notice id is deduplicated.

## Gaps

- A flood opens only one incident; a second flood event while the first is open is skipped by
  the notice-id check (`NOTICE-INCIDENT-FLOOD-<year>-<day>` includes the day, so a later day
  can open another, but the `MAX_INCIDENTS` cap and the `flood` kind are not scoped per event).
- `openIncident` can also be invoked directly by the agent for any kind, so an incident is
  not evidence that a flood occurred.

## Fix

- Bind the incident to `eventId` and refuse a duplicate open for the same event id.
