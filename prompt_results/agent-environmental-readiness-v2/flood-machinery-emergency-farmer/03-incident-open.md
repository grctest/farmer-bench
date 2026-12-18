# Stage 3 — Incident open

Question: does a flood open a real incident automatically?

## What works

- **source-verified** a triggered flood maps to `incidentKind: 'flood'` and calls `openIncident(base, 'flood', clock, seed, { eventId, severity, deadlineTick })`, then appends one `INCIDENT_FLOOD_OPENED` handoff notice naming `respond_to_incident` (`src/farmbench/engine/events.ts` ~L1102-1143).
- **source-verified** `INCIDENT_PLAYBOOKS.flood` is `lossPerDayCents: 22_000`, `deadlineDays: 2`, actions `move_machinery` 3,500 / `sandbag` 2,500 / `pump` 3,000 (`src/farmbench/engine/emergency-response.ts` ~L51-64).
- **source-verified** `openIncident` refuses at `MAX_INCIDENTS` 12 and derives the id from a seeded draw (`emergency-response.ts` ~L374-378); `open_incident` is a registered operations tool (`src/farmbench/tools/registry/emergency-response.ts` ~L20-43).

## Gaps

- The id is `INC-<year>-<day>-<draw(day, kind)>` with no uniqueness check. Two opens of the same kind on the same day — `open_incident` twice, or a manual flood incident plus the auto-open — produce duplicate ids that `assertIncidentState` rejects (`src/farmbench/engine/state/invariants-extra.ts` ~L2139-2153). A tool call returns `VALIDATION_ERROR`; the same collision inside the tick throws at `src/farmbench/engine/tick.ts` ~L117 and aborts the run.
- Incidents are append-only (cap 12, never pruned). Once full, the auto-open loop silently `continue`s (`events.ts` ~L1128), so a flood opens no incident and therefore no asset exposure.
- `open_incident` has no event prerequisite, and the flood playbook grants asset protection: a fictitious flood incident (free to open, 9,000c to contain all three actions) undercuts the 25,000c `protect_flood_assets` path.
- `deadlineTick` is persisted from `event.expiresAtTick` (`events.ts` ~L1126) but never read by `advanceIncidentsNight`, which recomputes from `openedDay + deadlineDays` (`emergency-response.ts` ~L646-651).
- Two flood events on the same day open only one incident: the handoff notice id is day-scoped (`events.ts` ~L1119-1122).

## Fix

- `emergency-response.ts#openIncident`: make the id unique (include ticks/phase or a monotonic sequence) and refuse a duplicate.
- Add a Night or response-time close/prune path for contained/escalated incidents so the cap cannot disable auto-opening.
- Require a linked active flood event before the flood playbook's asset effects apply, or reject `open_incident` for kind `flood` with no active flood event.
- Use the persisted `deadlineTick` in `advanceIncidentsNight` when present.
