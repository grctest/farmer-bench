# Stage 1 - Trigger

Incidents open from two paths: automatic handoff from staged catalog events
(closed kind mapping) and the `open_incident` tool (any published kind, no event
prerequisite). A caller cannot invent an undocumented kind, but can open a
hazard that never happened.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `open_incident` (`kind`/`incidentKind`) | `emergencyResponseToolEntries` order 95.1, domain `operations`, phase `M/A/E` | `open_incident` invoke | `openIncident` appends one `IncidentState` and a high-severity notice | `advanceIncidentsNight` later | `extendedSystems.incidents`, bounded by `MAX_INCIDENTS` 12; id `INC-<year>-<day>-<seeded draw>` | `INCIDENT_<KIND>` notice; `incidentAlerts` lists remaining actions and deadline | None at open | `src/farmbench/tools/registry/emergency-response.ts:19-43`; `src/farmbench/engine/emergency-response.ts#openIncident` | source-verified |
| Kind authority | Same | Same | Same | `isIncidentKind` checks `Object.hasOwn(INCIDENT_PLAYBOOKS, kind)`; unknown -> `UNKNOWN_ID` | - | `IncidentKind` is the keyof of the playbook table | - | - | `src/farmbench/engine/emergency-response.ts#isIncidentKind`, `#INCIDENT_PLAYBOOKS` | source-verified |
| Event handoff | engine only | `createEventSystem` | Event staging | Maps catalog events to kinds (flood, fire->barn_fire, hail, wind/derecho->wind, replant_squeeze, power_outage/storm outage); skips when the handoff notice already exists | Tick | Descriptor `{eventId, severity, deadlineTick}` persisted on the incident | `NOTICE-INCIDENT-<KIND>-<year>-<day>` | - | `src/farmbench/engine/events.ts:1115-1148` | source-verified |
| Caller cannot invent | Same | Same | Same | Any string not in the table is refused | - | - | - | - | `src/farmbench/tools/registry/emergency-response.ts:31-34` | source-verified |
| No event prerequisite | Same | Always available | Same | The tool opens a fire/flood/outage without any active event or descriptor | - | `eventId`, `severity`, `deadlineTick` absent | - | - | `src/farmbench/tools/registry/emergency-response.ts:35-37` | source-verified |
| Cap | Same | Same | `openIncident` | 12 retained incidents -> `RECORD_CAP_EXCEEDED`; nothing archives contained incidents | - | `MAX_INCIDENTS` | - | - | `src/farmbench/engine/emergency-response.ts:370-373` | source-verified |

## Walk decision

- Only documented event kinds open incidents: **present** (closed table).
- A caller cannot invent one: **present**.
- But a caller can open one with no hazard behind it, which matters because
  playbook actions stamp persistent protection (F113-02). Partially functional.
