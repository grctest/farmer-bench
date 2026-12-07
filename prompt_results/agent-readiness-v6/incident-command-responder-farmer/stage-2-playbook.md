# Stage 2 - Playbook

`INCIDENT_PLAYBOOKS` defines real, distinct actions and costs per kind.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Action ids published via `remainingActions` from `open_incident`/`respond_to_incident`/`get_incident_status` |
| Distinct per kind | Pass | Barn fire 3 actions, flood 3, animal escape 2, spill 3, outage 2, hail 3, wind 3, replant 3 (`emergency-response.ts:36-151`) |
| Real costs | Pass | Each action carries `costCents`; overdue responses charge 1.5x (`425-451`) |
| Real loss | Pass | Each kind has `lossPerDayCents` and `deadlineDays` |

## Trace

- Source symbol: [[src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS]]. Evidence class: **source-verified**.

Fully functional - playbooks are not cosmetic constants; they drive costs, losses and asset effects.
