# Incidents

Event→incident handoff exists and playbooks charge real costs with one escalation loss per missed deadline.

- **S** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` defines per-kind `deadlineDays`, `lossPerDayCents` and ordered `actions` with costs (for example `chemical_spill`: 1 day, 18,000¢/day, contain 2,800¢ + notify 600¢ + clean_up 3,600¢). `#openIncident` (`:265`), `#respondToIncident` (`:318`), `#advanceIncidentsNight` and `#incidentAlerts` (`:470`) implement the lifecycle; `events.ts:565` opens incidents from hazards.
- **S** `src/farmbench/tools/registry/emergency-response.ts` exposes `open_incident`, `respond_to_incident`, `get_incident_status`; `lat.md/runner-scripts.md#Emergency response playbooks` matches the model.
- **S / finding** tool results expose `{incidentId, contained}` rather than the playbook's remaining actions/deadline from `Observation.deadlines`; finding EF-3 (Medium): return `remainingActions` and push each open incident's `deadlineDays`/`lossPerDayCents` into `buildObservation` with `enablingTool:'respond_to_incident'`.
- **R** no end-to-end incident probe (open → respond → miss deadline) was executed in this pass; the cost/escalation claims are source-verified, not measured here. The earlier audit's 18,000¢ single-charge result is not reused as evidence.

Verdict: incident money mechanics are real; deadline discoverability is the gap.
