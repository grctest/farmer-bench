# Stage 5 — Playbooks

**Question:** are incident playbooks reachable and do they produce real response actions?

## Source-verified caller chain

`open_incident` / `get_incident_status` / `respond_to_incident` (`src/farmbench/tools/registry/emergency-response.ts:18-103`) → `src/farmbench/engine/emergency-response.ts`:

- `INCIDENT_PLAYBOOKS` (:29-144) publishes eight kinds (barn_fire, flood, animal_escape, chemical_spill, power_outage, hail, wind, replant_squeeze) with action ids, costs, deadlines and `lossPerDayCents`.
- `openIncident` (:265-315) writes a bounded incident record plus a notice and returns `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool`.
- `respondToIncident` (:317-409) validates the action, charges it through a balanced ledger entry, marks containment, and applies `applyPlaybookAssetEffect` (:170-206) for flood `move_machinery`→`floodSafe`, flood `sandbag`→`floodProtected`, outage `check_cold_chain`→`coldStore`. Escalated actions cost 1.5×.
- `advanceIncidentsNight` (:411-467) posts one unmitigated loss per overdue open incident, reduced by containment fraction, and is called from `src/farmbench/engine/labor-system.ts:689`.
- `incidentAlerts` (:469-496) and `get_incident_status` expose remaining actions and deadlines; the observation mirrors them at `observe-views.ts:1396-1416`.

## Gaps / broken

- **Only flood and power_outage auto-open incidents** (`src/farmbench/engine/events.ts:552-581`): the handoff `if` accepts `event.eventId === 'flood'` or outage kinds only. Hail, wind and replant_squeeze stages create events but no incident, so the agent must manually call `open_incident` to get a playbook for those stages — a non-obvious extra step the tools do not advertise.
- `applyPlaybookAssetEffect` has no branch for hail/wind/replant-squeeze actions, so `scout_stand`, `file_claim`, `prepare_replant`, `get_replant_advice`, `order_seed` and `replant_field` record a charge and an action row only.

**Verdict:** playbooks are real for flood/outage; partial for the campaign's hail/wind/replant stages. **Runtime-probed: none.**
