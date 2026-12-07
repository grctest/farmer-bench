# Stage 1 - Trigger

Only documented event kinds open incidents; a caller cannot invent one.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Kinds are closed | Pass | `isIncidentKind` gates against `INCIDENT_PLAYBOOKS` (`tools/registry/emergency-response.ts:31-34`) |
| Opened by the world | **Fail** | The public `open_incident` tool calls [[src/farmbench/engine/emergency-response.ts#openIncident]] directly with no active event or hazard (`emergency-response.ts:29-41`) |
| Event-linked path exists | Pass | `events.ts:1117` opens an incident with an `IncidentDescriptor` (eventId/severity/deadlineTick) |
| Unique id | Pass | Seeded id `INC-<year>-<day>-<draw>` (`emergency-response.ts:370-371`) |
| Cap | Pass | `MAX_INCIDENTS = 12` (`emergency-response.ts:157`, `367-369`) |
| Observable | Pass | High-severity notice (`388-395`) and `incidentAlerts` (`652-679`) |

## Trace

- Tool/schema: `open_incident` (kind/incidentKind), phase `M/A/E`.
- Handler: `emergency-response.ts:29-41`.
- Engine mutation: appends to `extendedSystems.incidents`.
- Scheduler/Night: losses handled in `advanceIncidentsNight`.
- Ledger/NAV: none on open.
- Source symbol: [[src/farmbench/engine/emergency-response.ts#openIncident]]. Evidence class: **source-verified**.

The documented kinds are enforced, but occurrence is caller-invented (F113-01).
