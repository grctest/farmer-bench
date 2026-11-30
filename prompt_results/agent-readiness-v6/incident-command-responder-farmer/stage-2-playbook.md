# Stage 2 — Playbook

`INCIDENT_PLAYBOOKS` publishes eight kinds with distinct action ids, costs, deadlines and daily losses, and every published value is consumed by the live response and Night paths. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | action ids returned by `open_incident` / `get_incident_status` remainingActions |
| Reachable | Pass | each kind opens with concrete actions (2–3 per playbook) |
| Executed | Pass | `respondToIncident` looks up `profile.actions.find(id === action)` |
| Effective | Pass | `lossPerDayCents`, deadlines and action costs used in ledger/Night math |
| Observable | Pass | `incidentAlerts` and response data publish remaining actions and deadline |
| Settled/durable | Pass | action records persisted on `IncidentState.actions` |
| Repeatable | Pass | `MAX_INCIDENT_ACTIONS` bound; duplicate action refused |

## Complete trace

- **Public tool / action:** playbook actions are addressed by `respond_to_incident action=<id>`; ids come from `remainingActions` of `open_incident`/`get_incident_status`.
- **Registration / predicate:** `emergencyResponseToolEntries` (order 95.2) is registered in `TOOL_REGISTRY` and provider-visible.
- **Handler:** `emergency-response.ts:361-363` resolves the profile and rejects unknown actions with `VALIDATION_ERROR`.
- **Engine mutation:** each completed action pushes an `IncidentActionRecord` (`action`, `yearIndex`, `day`, `costCents`) and posts a `repairs` debit / `cash` credit (emergency-response.ts:375-407).
- **Scheduler / Night:** `advanceIncidentsNight` (emergency-response.ts:451) uses `profile.lossPerDayCents` and `profile.deadlineDays`.
- **Persisted state / invariants:** incidents stored on extended systems, bounded records.
- **Observation / alert:** `remainingPlaybookActions` (emergency-response.ts:209-217) derives remaining actions from state.
- **Ledger / NAV:** `repairs`/`cash` ledger legs adjust cash once per action.
- **Source symbols:** `emergency-response.ts#INCIDENT_PLAYBOOKS:29`, `#remainingPlaybookActions:209`, `#respondToIncident:348`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `INCIDENT_PLAYBOOKS`, `respondToIncident`, `incidentContainmentRate`, `emergencyResponseToolEntries`, `scoreEventResponse`. Historical stage analysis above is retained.
