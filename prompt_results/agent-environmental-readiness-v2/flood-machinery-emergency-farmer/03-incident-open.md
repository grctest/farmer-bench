# 03 — Incident open

## Question

`openIncident`, `INCIDENT_PLAYBOOKS`; does a flood open a real incident automatically?

## What works

- `INCIDENT_PLAYBOOKS.flood` is published with label “Field or yard flooding”, a 2-day deadline, a 22,000¢/day unmitigated loss and three actions: `move_machinery` (3,500¢), `sandbag` (2,500¢) and `pump` (3,000¢) (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`).
- `openIncident` creates a bounded incident record (`INC-<year>-<day>-<draw>`), a high-severity notice, a deadline and an enabling tool of `respond_to_incident`; it attaches the event id, severity and tick (`#openIncident`).
- `createEventSystem` maps an active `flood` event to incident kind `flood` and calls `openIncident`; it adds a handoff notice with `use respond_to_incident to mitigate` (`src/farmbench/engine/events.ts#createEventSystem`). This is the automatic opening path described in `lat.md/runner-scripts.md`.
- The incident state is persisted on the optional `extendedSystems.incidents` seam and is validated by `assertIncidentState` (`lat.md/state-seams.md`, `lat.md/invariants.md`).

## What is broken or missing for an AI agent

- **Night floods arrive with zero response window.** If the seeded flood rolls during the Night tick, `createEventSystem` opens the incident and, in the same tick, sees `clock.phase === 'night'`, finds the open flood incident, and calls `applyFloodAssetExposure`. The agent cannot respond before the first asset damage.
- **The maximum-incident cap fails silently.** `openIncident` refuses with `RECORD_CAP_EXCEEDED` when 12 incidents exist; `createEventSystem` ignores the failure and continues, so a flood can occur with no incident, no alert, and no asset exposure (because asset exposure requires an open flood incident).
- **Flood deadline is coarse and not tied to event duration.** `openIncident` exposes a `deadlineDay` from `profile.deadlineDays` (2 days) while the event can last 3 days (12 ticks) or, when armed, 17.5 days. The incident record carries `deadlineTick` from the event, but the player-facing deadline and nightly-loss logic use the 2-day book deadline.
- **The incident card does not surface actionable asset ids or the `protect_flood_assets` path.** The observation lists remaining action ids, but not machine/structure ids or the fact that asset-targeted actions currently fail through `respond_to_incident`.

## Evidence

- Runtime: seed 15, day 248 morning `/tmp/flood_probe4.json` → `trigger.floodEventPresent = true`, `incident = { id: 'INC-0-248-796303', status: 'open', remainingActions: ['move_machinery','sandbag','pump'], lossPerDayCents: 22000, deadlineDay: 250 }`; `get_observation` reported the same incident under `externalities.incidents`.
- Runtime: seed 12, day 28 night `/tmp/flood_probe4.json` → `nightFlood.floodEvents` has a night event, `incidents` includes a flood incident opened on day 28, and `damageNotices` already reports 18 exposed assets at the Night tick.
- Source: incident auto-open mapping is in `src/farmbench/engine/events.ts` around the `incidentKind` assignment; `MAX_INCIDENTS = 12` in `src/farmbench/engine/emergency-response.ts`.

## Fixes

See F-05 (night response window), F-03 (weather-triggered pre-warning) and F-04/F-01 (deadline/action surface) in [findings-and-fixes.md](findings-and-fixes.md).

