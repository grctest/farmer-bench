# Stage 4 — Incident response

Stage verdict: **Partially functional** (F16-02, Low). Evidence: **source-verified**.

## Scope

`open_incident`, `respond_to_incident`, `get_incident_status`; exact playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge per missed deadline and recovery after escalation.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | incident tools registered once. | source-verified |
| Reachable | Incident kind/playbook prerequisites. | source-verified |
| Executed | `openIncident`/`respondToIncident` mutate incident state. | source-verified |
| Effective | `advanceIncidentsNight` posts one charge then flips to `escalated`; no further accrual (F16-02). | source-verified |
| Observable/recoverable | `incidentAlerts` and status disclose deadlines. | source-verified |
| Settled/durable | Single loss posting once; incident records bounded. | source-verified |
| Repeatable/economical | Duplicate responses rejected; escalation stops accrual (F16-02). | source-verified |

## Complete trace

- **Public tool / action and schema:** `open_incident`, `respond_to_incident`, `get_incident_status`.
- **Registration and availability predicate:** `emergencyResponseToolEntries`; playbook kind.
- **Handler:** `openIncident`/`respondToIncident` write incident state and cash costs.
- **Engine mutation:** `advanceIncidentsNight:412-463` posts one unmitigated-loss charge and sets `status: 'escalated'` (452); guard at 426 requires `status === 'open'`.
- **Scheduler / Night caller:** `runNightDomainPasses:689` calls `advanceIncidentsNight`.
- **Persisted state and invariants:** `assertStateInvariants` bounds incident records.
- **Observation / alert:** `incidentAlerts`, status and enabling tools.
- **Ledger / NAV / settlement:** One loss posting then escalation; cash updated once.

Exact source symbols: src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS / #openIncident / #respondToIncident / #advanceIncidentsNight:412-463 / #incidentAlerts; src/farmbench/engine/labor-system.ts#runNightDomainPasses:689.

## Positive path

Open an incident, respond within the deadline with containment; assert one cost posting and no loss charge.

## Negative / guard path

Miss the deadline; assert one loss posting and `escalated`, then a second missed deadline shows no further accrual (F16-02).

## Findings raised in this stage

F16-02. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`; `emergency-response.ts` unchanged). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
