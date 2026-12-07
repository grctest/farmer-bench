# Stage 3 — Incident open (`openIncident`, `INCIDENT_PLAYBOOKS`)

A flood must open a real incident.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Playbook | `flood`: 22,000c/day, 2-day deadline, 3 actions | `src/farmbench/engine/emergency-response.ts:47-60` |
| Auto-open | Triggered `flood` event -> `openIncident(..., 'flood', ...)` | `src/farmbench/engine/events.ts:1096-1137` |
| Handoff notice | `INCIDENT_FLOOD_OPENED` naming `respond_to_incident` | `src/farmbench/engine/events.ts:1113-1136` |
| Manual open tool | `open_incident` (`kind`) | `src/farmbench/tools/registry/emergency-response.ts:20-43` |
| Record cap | `MAX_INCIDENTS = 12` | `src/farmbench/engine/emergency-response.ts:157` |
| Persisted state | `extendedSystems.incidents` | `:327-332,396-405` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `open_incident`, and the event system as an automatic caller.
- **Registration/availability:** `emergencyResponseToolEntries` registered (`tools/registry.ts:178`).
- **Handler:** validates kind, draws a stable id, appends the incident and a high-severity notice.
- **Engine mutation:** appends to the incident seam and notices.
- **Scheduler/Night caller:** `createEventSystem` on a triggered event.
- **Persisted state/invariants:** bounded by the record cap.
- **Observation/alert:** `INCIDENT_FLOOD` and the handoff notice.
- **Ledger/NAV:** no post at open; losses begin after the deadline.
- **Source symbol file:line:** `src/farmbench/engine/emergency-response.ts:357-422`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** A flood auto-opens a flood incident with a real playbook and an actionable notice.
