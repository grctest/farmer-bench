# Stage 1 — Trigger

Only the eight published incident kinds can open an incident; both the event-driven path and the `open_incident` tool enforce `isIncidentKind`, so a caller cannot invent a new kind. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `open_incident` (registry/emergency-response.ts:21-43) with full schema |
| Reachable | Pass | `engine/events.ts:752-780` auto-opens incidents from documented event kinds |
| Executed | Pass | `openIncident` (emergency-response.ts:280-345) writes a bounded incident + notice |
| Effective | Pass | notice, deadlineDay, lossPerDayCents, enabling tool all state-derived |
| Observable | Pass | `incidentAlerts` (emergency-response.ts:509) and `get_incident_status` |
| Settled/durable | Pass | incident persisted on `extendedSystems.incidents` |
| Repeatable | Pass | seeded id `INC-<year>-<day>-<draw>`, cap `MAX_INCIDENTS` = 12 |

## Complete trace

- **Public tool / schema:** `open_incident` (order 95.1, domain `operations`, phase `M/A/E`) args `kind`/`incidentKind` restricted by `isIncidentKind`; returns `incidentId`, `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool: respond_to_incident`.
- **Registration / predicate:** `emergencyResponseToolEntries` (registry/emergency-response.ts:19) → `TOOL_REGISTRY` (registry.ts:174); `providerVisibleTools` / `exportToolSchemas`; `validateToolArgs` + `normalizeToolArgKeys` then `invokeTool`.
- **Handler:** `registry/emergency-response.ts:29-41` validates kind then calls `openIncident(state, kind, state.clock, seed)`.
- **Engine mutation:** `openIncident` (emergency-response.ts:280-345) creates an `IncidentState` (`status: open`, `actions: []`, `lossPosted: false`, optional event descriptor) and appends a `NOTICE-<id>`.
- **Scheduler / Night:** event path `engine/events.ts:764` calls `openIncident` with a real `IncidentDescriptor`; Night loss pass is `advanceIncidentsNight` via `labor-system.ts:689`.
- **Persisted state / invariants:** `state.extendedSystems.incidents`, `state.notices`; bounded by `MAX_INCIDENTS`, `MAX_INCIDENT_ACTIONS`.
- **Observation / alert:** `incidentAlerts` (emergency-response.ts:509-535) with remaining actions and deadline day; `get_incident_status` exposes all incidents plus `containmentPct`.
- **Ledger / NAV:** none at open; costs post on response/loss.
- **Source symbols:** `emergency-response.ts#INCIDENT_PLAYBOOKS:29`, `#isIncidentKind:156`, `#openIncident:280`; `registry/emergency-response.ts#open_incident:23`; `events.ts:764`.
- **Evidence class:** source-verified.

## Note (not a finding)

`open_incident` lets the agent self-report a documented kind without an event. This is disclosed in the tool and cannot mint value (an ignored incident only costs cash), so it is recorded as a documented caveat, not a defect.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate`, `emergencyResponseToolEntries`, `scoreEventResponse`. Historical stage analysis above is retained.
