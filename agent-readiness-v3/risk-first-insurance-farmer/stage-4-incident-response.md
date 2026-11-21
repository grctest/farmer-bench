# Stage 4 — Incident response

Do playbook actions cost real money, contain the incident, and stop the nightly loss?

## Intended behavior

`lat.md/runner-scripts#Scripted runs and runners#Emergency response playbooks` states that `INCIDENT_PLAYBOOKS` publishes fire, flood, escape, spill and outage playbooks with action costs, deadlines and daily losses; `openIncident` posts a high-severity notice, `respondToIncident` charges each action to `repairs` and marks containment when all actions are done, `advanceIncidentsNight` posts one `losses` charge while overdue, and `incidentAlerts` feeds observation.

## What works now

- The full loop is functional on seed 1. Probe: `open_incident { kind: 'flood' }` → `OK` with `incidentId` and `contained: false`; `get_incident_status` showed one open incident, `alerts: 1`, `containmentPct: 0`; three `respond_to_incident` calls (`move_machinery` 3,500¢, `sandbag` 2,500¢, `pump` 3,000¢) all returned `OK`, and status then reported `status: 'contained'`, `contained: true`, with the three action records and their costs.
- Costs are real ledger postings to `repairs` (`src/farmbench/engine/emergency-response.ts#respondToIncident`); the nightly unmitigated-loss charge posts one `losses` entry per overdue open incident (`src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`, `:256-289`).
- `get_incident_status` is `phase: '*'`, `readOnly: true` and works during the reflection phase (probe returned `OK` there), consistent with RF-16's fix.
- Incident notices reach observation via `incidentAlerts` (`src/farmbench/engine/emergency-response.ts#incidentAlerts`).

## What is broken / still missing now

- No functional gap found in the incident loop itself. Two discovery caveats remain:
  - `open_incident` and `respond_to_incident` are mutation tools and are blocked during reflection until `end_day`; the agent must schedule them in morning/afternoon/evening.
  - The incident id returned by `open_incident` must be passed back as `incidentId` to `respond_to_incident`; that key is present in the per-tool fallback (`src/farmbench/tools/input-schema-fallbacks.json`), so schema-driven providers can express it.
- The `risk_first_insurance` driver never opens or contains an incident (RF-7), so this working loop has no scenario regression coverage.

## Exact fixes

- No code fix required for the incident mechanics.
- Extend the `risk_first_insurance` driver script in `src/farmbench/runner/lifecycle-drivers.ts` to open and contain one incident so the working loop is regression-tested (RF-7).
