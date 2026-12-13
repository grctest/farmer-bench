# Stage 2 - Playbook

`INCIDENT_PLAYBOOKS` defines eight distinct incident kinds, each with its own
label, per-overdue-window loss, deadline and action set with individual costs.
Every action id is validated against its own kind's list.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `open_incident`, `respond_to_incident`, `get_incident_status` | Orders 95.1-95.3; status phase `*`, read-only | Registry handlers | - | - | - | `get_incident_status` returns incidents, alerts and containment | - | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` | source-verified |
| Distinct cost/actions per kind | Same | Same | `respondToIncident` | `profile = INCIDENT_PLAYBOOKS[incident.kind]`; `step = profile.actions.find(id === action)` | - | - | - | - | `src/farmbench/engine/emergency-response.ts#respondToIncident:453-455` | source-verified |
| Published table | - | - | - | barn_fire 45,000c/window, 1 day, 3 actions (4,000/2,000/1,500); flood 22,000, 2 days, 3 (3,500/2,500/3,000); animal_escape 8,000, 1 day, 2 (1,200/2,200); chemical_spill 18,000, 1 day, 3 (2,800/600/3,600); power_outage 12,000, 1 day, 2 (1,800/1,400); hail 16,000, 1 day, 3 (900/1,200/1,500); wind 14,000, 1 day, 3 (900/1,600/1,200); replant_squeeze 10,000, 3 days, 3 (600/2,200/3,200) | - | - | - | - | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS:40-155` | source-verified |
| Action ids validated | `respond_to_incident` (`incidentId`, `action`) | Order 95.2 | Registry invoke | Wrong action -> `VALIDATION_ERROR`; duplicate action -> `PRECONDITION_FAILED`; more than 8 actions -> `RECORD_CAP_EXCEEDED` | - | `MAX_INCIDENT_ACTIONS` 8 | - | - | `src/farmbench/engine/emergency-response.ts:454-462` | source-verified |
| Insurance read | - | - | `INCIDENT_PLAYBOOKS[incident.kind]` in non-crop insurance | Reads the playbook loss to price a claim | - | - | - | - | `src/farmbench/engine/non-crop-insurance.ts:647` | source-verified |
| Observation read | - | - | `INCIDENT_PLAYBOOKS[incident.kind]` in observe-views | Projects label/actions | - | - | - | - | `src/farmbench/engine/observe-views.ts:1730` | source-verified |

## Walk decision

- `INCIDENT_PLAYBOOKS` defines real, distinct actions and costs per kind:
  **present**.
- Fully functional: **yes**.
