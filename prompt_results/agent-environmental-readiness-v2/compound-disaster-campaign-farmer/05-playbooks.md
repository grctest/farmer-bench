# Stage 5 - Playbooks

Lens: are incident playbooks reachable and do they produce real response
actions (scouting, claims, replanning)? Evidence **source-verified**; no runtime
probe.

## What works

- `emergency-response.ts#INCIDENT_PLAYBOOKS` (lines ~40-155) ships eight
  playbooks: `barn_fire`, `flood`, `animal_escape`, `chemical_spill`,
  `power_outage`, `hail`, `wind`, `replant_squeeze`, each with ordered actions,
  per-action costs, a per-day loss and a deadline.
- `open_incident`, `respond_to_incident` and `get_incident_status` are
  registered in the operations domain
  (`tools/registry/emergency-response.ts#emergencyResponseToolEntries`, orders
  95.1-95.3).
- Campaign steps auto-open incidents for flood, hail, wind/derecho,
  replant_squeeze and power_outage (`events.ts` lines ~1102-1143), with a
  per-kind/day handoff notice id so replay cannot duplicate the open.
- `respondToIncident` (lines ~443-572) charges each action once (ledger
  `onceKey`), requires cash, applies a 1.5x late surcharge on escalated
  incidents, records the action, marks containment all-or-nothing, and applies
  real asset effects for flood (`floodSafe`, `floodProtected`) and power
  (`coldStore`).
- `advanceIncidentsNight` (lines ~622-734) posts one bounded loss per missed
  deadline, heals a dropped action marker from the journal, and escalates.
- `get_incident_status` exposes open incidents, alerts, remaining actions and
  containment rate; the observation publishes the same board
  (`observe-views.ts` lines ~2185-2210).

## Re-audit status

- Previous Low L1 (no playbook for `price_spike`/`fuel_shortage`) - **still
  present**. Additionally, `fuel_shortage` has no engine consumer at all
  outside its magnitude band, so that campaign step is notice-only.
- New Low N9: several action labels promise effects the engine does not
  deliver - the incident action `get_replant_advice` returns no economics (the
  separate read-only tool of the same name does), hail `file_claim` files no
  claim and `prepare_replant` prepares nothing. Their only settled effect is
  the containment credit in the loss formula.
- New Medium N6: the replant playbook has no integrity gates (see stage 6).
- New Medium N7: the scripted `compound_disaster_year` driver never calls the
  playbooks, so their end-to-end behavior has no automated reference coverage.

## Gaps for an agent

- An incident record tells the agent the incident `kind` and the linked
  `eventId`, but not which campaign step opened it; the agent must join the
  event id itself.
- The response score returned by `respond_to_incident` is labelled
  `ADVISORY_ONLY` when no event severity is linked
  (`registry/emergency-response.ts` lines ~83-109); it does not settle anything.
- No ordering requirement: an agent can perform later playbook actions first
  (e.g. replant before ordering seed), which is how N6 no-ops arise.

## Verdict

**Reachable and functional** for the hazards that have playbooks; labels and
gates need tightening.
