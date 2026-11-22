# Stage 5 — Playbooks

Question: are incident playbooks reachable and do they produce real response actions (scouting, claims, replanning)? **Yes — the playbook engine is real and settles cash — but it is disconnected from the hazard events and has no hail/wind/replant response.**

## What works

- `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS:15-80`) is a consumable table of five kinds with `lossPerDayCents`, `deadlineDays`, and priced actions: `barn_fire`, `flood` (`:26-39`: move_machinery/sandbag/pump), `animal_escape`, `chemical_spill`, `power_outage` (`:63-79`). `IncidentKind` is derived from it (`:83`) and `isIncidentKind` (`:92-94`) validates inputs.
- Real state mutation: `openIncident` (`:135-178`) writes `extendedSystems.incidents` and a notice; `respondToIncident` (`:181-253`) validates the action and duplicate, charges `costCents` through `postLedgerEntry` (`repairs` debit / `cash` credit, `:221-237`), updates cash from the ledger (`:245-248`), and marks `contained` when all actions are done (`:215-220`). `advanceIncidentsNight` (`:256-305`) posts a bounded once-per-incident unmitigated loss to `losses`/`cash` after the deadline. Bounded caps: `MAX_INCIDENTS = 12` (`:86`), `MAX_INCIDENT_ACTIONS = 8` (`:89`).
- Reachable through public tools: `emergencyResponseToolEntries` (`src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries:17-88`) exposes `open_incident` (`:21-41`), `respond_to_incident` (`:45-66`), and `get_incident_status` (`:70-87`); the group is assembled in `src/farmbench/tools/registry.ts:155`. [[lat.md/tool-catalog#Info, compliance, and systems]] [[lat.md/runner-scripts#Emergency response playbooks]]
- The Night loss is actually wired: `advanceIncidentsNight` is imported and called in `src/farmbench/engine/labor-system.ts:8,546`, which runs in the standard system set. Alerts are surfaced by `incidentAlerts` (`emergency-response.ts:308-325`) via `buildObservation` (`observe.ts:113,943`), and containment is measured by `incidentContainmentRate` (`:328-335`).
- Schema fallbacks expose the handler arguments: `src/farmbench/tools/input-schema-fallbacks.json` lists `kind`/`incidentKind` for `open_incident` and `incidentId`/`incident_id` for `respond_to_incident`; `toolArgSchema` types them (`input-schema-fallbacks.ts:253-267`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **F-05 — incidents are agent-declared only.** `openIncident` is called solely by the `open_incident` tool; no event/system auto-opens an incident when `hail` or `flood` fires. The agent must notice a hazard in `get_events` and *manually* declare a matching incident — there is no `hazard → playbook` bridge and no enabling alert with an incident id.
- **F-05a — wrong playbook kinds for this persona.** `INCIDENT_PLAYBOOKS` has no `hail`, `wind`, `derecho`, or `replant_squeeze` kind. The `flood` playbook (`:26-39`) is machinery/yard focused (move machinery, sandbag, pump); it does not scout crops, file a claim, or replant. Scouting/claims/replanning are not playbook actions anywhere in `emergency-response.ts`.
- **F-05b — no campaign linkage to `power_outage`.** The `derecho_recovery` campaign schedules a `power_outage` step (`weather.ts:1017-1022`), and the `power_outage` playbook exists, but the campaign step never opens the incident; the `EVENT_GRID_OUTAGE` notice in `events.ts:263-278` only advises buying a generator asset. The two subsystems are parallel, not integrated.
- **F-06 — response is notice + cash only.** `respondToIncident` posts costs and flips status but does not change crop state, water, or work orders; "response" cannot mitigate the `hailActive`/`floodActive` quality debits in `agronomy.ts:1002-1018`. [[lat.md/compliance-trade#Records and logbooks]]

## How to fix

1. Add a `hazardKind` → `IncidentKind` bridge in `createEventSystem` (or a new campaign system): when a `hail`/`flood`/`power_outage` event or campaign step activates, call `openIncident` and attach the incident id to the event/observation alert with an `enablingTool: 'respond_to_incident'`.
2. Extend `INCIDENT_PLAYBOOKS` with `hail` and `replant_squeeze` profiles whose actions map to real seams — e.g. `scout_fields` (scouting work order), `file_claim` (insurance seam), `replan_replant` (plant work order with `replant:true`) — by calling existing engine functions rather than only posting a ledger debit.
3. Make at least one response action actually mitigate the corresponding hazard effect (e.g. a `protect_stand` action that raises a per-field hail/flood tolerance read by `agronomy.ts:1002-1018`), so response is not purely a cash cost.
4. Document the flood/power-outage playbook in [[lat.md/compliance-trade]] or [[lat.md/runner-scripts]] with the new linkage so intent matches implementation.

## Evidence

Source-verified: `emergency-response.ts:15-335`; `registry/emergency-response.ts:17-88`; `registry.ts:155`; `labor-system.ts:8,546`; `observe.ts:113,943`; `input-schema-fallbacks.json` (per-tool keys); `events.ts:263-278`; `weather.ts:1017-1022`; `agronomy.ts:1002-1018`. Runtime seeded probe unavailable (environment EIO); see folder README.

Cross-links: [stage 4 — compounding](stage-4-compounding.md) · [stage 6 — replant squeeze](stage-6-replant-squeeze.md) · [findings](findings-and-fixes.md)
