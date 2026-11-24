# Stage 4 — Incident response

**Current state: works.**

`open_incident`, `respond_to_incident` and `get_incident_status` are registered through `src/farmbench/tools/registry/emergency-response.ts` over `src/farmbench/engine/emergency-response.ts#openIncident`/`respondToIncident`/`advanceIncidentsNight`/`incidentAlerts`. Playbook actions post real costs, containment is state-derived, and a single unmitigated-loss charge is applied per missed deadline at Night. No caller-controlled payout seam was found; this stage is unaffected by the retained discovery gaps. Source-verified, runtime not re-probed.
