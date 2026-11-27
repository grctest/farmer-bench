# Stage 4 — Incident response

Stage verdict: **Partially functional**.

## Scope

`open_incident`, `respond_to_incident`, `get_incident_status`; playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `open_incident`, `respond_to_incident`, `get_incident_status`; playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge. | source-verified |
| Reachable | Emergency tools (emergency-response.ts registry), `get_incident_status` (line 84). | source-verified |
| Executed | Registered once; action ids come from `INCIDENT_PLAYBOOKS` and the status tool's `remainingActions`. | source-verified |
| Effective | `respondToIncident` rejects duplicate actions, requires cash, posts the repair charge and applies the playbook asset effect; `advanceIncidentsNight` posts one escalation loss. | source-verified |
| Observable/recoverable | Alerts and status report remaining actions, deadline and `lossPerDayCents`. | source-verified |
| Settled/durable | Response charges and escalation loss post once; escalation stops further accrual (F16-02). | source-verified |
| Repeatable/economical | Open a flood, respond to both playbook actions before the deadline; assert containment, asset protection flags and two cash charges. / Respond twice to the same action or after containment; assert `PRECONDITION_FAILED` with unchanged cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** `open_incident`, `respond_to_incident`, `get_incident_status`; playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge.
- **Registration and availability predicate:** Emergency tools (emergency-response.ts registry), `get_incident_status` (line 84).
- **Handler:** Registered once; action ids come from `INCIDENT_PLAYBOOKS` and the status tool's `remainingActions`.
- **Engine mutation:** `respondToIncident` rejects duplicate actions, requires cash, posts the repair charge and applies the playbook asset effect; `advanceIncidentsNight` posts one escalation loss.
- **Scheduler / Night caller:** Night caller is `labor-system.ts#runNightDomainPasses:689`.
- **Persisted state and invariants:** Incident records are bounded by invariants; status transitions open→escalated→contained.
- **Observation / alert:** Alerts and status report remaining actions, deadline and `lossPerDayCents`.
- **Ledger / NAV / settlement:** Response charges and escalation loss post once; escalation stops further accrual (F16-02).

Exact source symbols: src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS; src/farmbench/engine/emergency-response.ts#openIncident; src/farmbench/engine/emergency-response.ts#respondToIncident; src/farmbench/engine/emergency-response.ts#advanceIncidentsNight; src/farmbench/engine/emergency-response.ts#incidentAlerts.

## Positive path

Open a flood, respond to both playbook actions before the deadline; assert containment, asset protection flags and two cash charges.

## Negative / guard path

Respond twice to the same action or after containment; assert `PRECONDITION_FAILED` with unchanged cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
