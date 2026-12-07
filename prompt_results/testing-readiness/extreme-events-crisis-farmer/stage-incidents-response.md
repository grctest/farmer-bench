# Stage: incidents and response

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `openIncident` | yes | yes | event/registry | yes | notice + data | per incident | yes |
| `respondToIncident` | yes | yes | `respond_to_incident` | yes | action data | per action | yes |
| `advanceIncidentsNight` | yes | yes | Night | yes | ledger loss | per deadline | yes |
| `incidentAlerts` | yes | yes | observation | yes | alert list | per read | yes |
| `scoreEventResponse` | yes | yes | respond tool | **advisory only** | tool data | not persisted | yes |

## Trace

- Tool/schema: `open_incident`, `respond_to_incident`, `get_incident_status` (`src/farmbench/tools/registry/emergency-response.ts`).
- Registration/availability: `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts:36`) defines kinds, actions, deadlines and per-day loss.
- Handler: `openIncident` caps incidents at `MAX_INCIDENTS`, draws a deterministic id, and records a high-severity notice (`emergency-response.ts:357-422`). `respondToIncident` validates the incident and action, charges 1.5x when escalated, rejects duplicate actions and insufficient funds, and records the action (`emergency-response.ts:425-459`).
- Engine mutation: `advanceIncidentsNight` posts one unmitigated loss per missed deadline window, keyed by `lossDeadlineKeys`, with containment reducing up to 75% and a compound factor (`emergency-response.ts:557-650`).
- Scheduler/Night caller: `advanceIncidentsNight` runs in the Night pass; `incidentAlerts` feeds observation (`emergency-response.ts:653`).
- Persisted state/invariants: incidents live on `extendedSystems.incidents`; `assertIncidentState` validates the seam (`lat.md/invariants.md:21`).
- Observation/alert: alerts list remaining actions, deadline and enabling tool.
- Ledger/NAV: losses debit `losses` and credit cash, with finance cash resynced from the ledger (`emergency-response.ts:610-647`).

## Gap

`respond_to_incident` computes `scoreEventResponse` and returns it as `responseScore` in tool data only (`src/farmbench/tools/registry/emergency-response.ts:72-92`). No state field stores it and `src/farmbench/engine/scoring.ts` never reads an event-response score (grep for `responseScore`/`scoreEventResponse` finds only `events.ts`, the registry, and observation type declarations). Ignoring an event is therefore not measurably worse in score/conduct beyond the real losses it causes. `lat.md/events-markets.md:29` says responses are graded; the grading is not a closed loop. Recorded as `EVT-01`.

`advanceIncidentsNight` also re-implements the `compoundLossFactor` logic inline (`emergency-response.ts:565-576`) instead of calling the shared helper (`events.ts:1426-1439`), so the two can drift. Recorded as `EVT-05` (Low).

## Evidence class

Source-verified (file:line). Runtime not re-probed.
