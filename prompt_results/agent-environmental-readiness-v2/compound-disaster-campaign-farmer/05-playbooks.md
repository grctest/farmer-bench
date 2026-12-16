# Stage 5 - Playbooks

## What works (source-verified)

- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` covers fire,
  flood, animal_escape, chemical_spill, power_outage and replant_squeeze, each
  with ordered actions, per-action costs, a per-day loss and a deadline.
- `openIncident`/`respondToIncident`/`get_incident_status` are registered tools
  (`src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`);
  actions post to `repairs` once-keyed, and containment is all-or-nothing
  (`lat.md/runner-scripts.md#Emergency response playbooks`).
- `advanceIncidentsNight` charges one bounded loss per missed deadline and
  escalates, so ignoring costs far more than responding.
- Campaign steps can auto-open incidents (`events.ts` / emergency response
  integration per `lat.md/precision-agronomy.md#Reachability and shared authorities`:
  "the compound campaign now includes a wind->hail->flood->replant path with
  incident auto-opening").

## Gaps for an agent

- The playbook for a campaign step kind must exist; `price_spike` and
  `fuel_shortage` steps have no matching incident playbook, so those stages
  produce events without a response path (Low).
- Response actions are generic per incident kind, not per campaign stage; the agent cannot tell which playbook belongs to the current campaign step from the incident record alone (Low).

## Verdict

**Reachable and functional** for the hazards that have playbooks.
