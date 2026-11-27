# Stage 5 — Playbooks (compound-disaster-campaign farmer)

**Stage question:** are incident playbooks reachable and do they produce real response actions (scouting, claims, replanning)?

Verdict: **Partially functional.** Playbooks are reachable, settle real cash, and mitigate loss via containment; but most campaign-stage actions are cost-only labels, and only flood/power actions have physical asset effects.

## What works

- `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS:29-144`) now includes `hail`, `wind` and `replant_squeeze` (`:94-143`) in addition to flood/fire/outage/escape/spill. Each has loss/day, deadline and priced actions.
- `openIncident` (`:265-315`) writes a real `IncidentState` with remaining actions, deadline and `enablingTool: 'respond_to_incident'`. `respondToIncident` (`:318-409`) charges cost to `repairs`/`cash`, records the action, updates containment status, and returns remaining actions. `advanceIncidentsNight` (`:412-467`) posts unmitigated loss scaled by `1 - containment*0.75` — a real cash consequence.
- Events auto-open incidents for applicable hazards (`src/farmbench/engine/events.ts:487-503`, notice `INCIDENT_<kind>_OPENED`), and `incidentAlerts` (`emergency-response.ts:470-496`) pushes an alert with `enablingTool`.
- Tools are registered via `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (assembled at `registry.ts:159`).
- Flood `move_machinery`/`sandbag` and outage `check_cold_chain` make real asset-state changes through `applyPlaybookAssetEffect` (`emergency-response.ts:171-206`).

## What is broken / missing

1. **Scout/claim/replant actions are ledger-only (High).** `applyPlaybookAssetEffect` (`:171-206`) has branches only for flood/power. The hail/wind `scout_stand`, `file_claim`, `secure_structures` and the `replant_squeeze` `get_replant_advice`/`order_seed`/`replant_field` actions do not scout a field, file an insurance claim via `reportCropLossNotice`, or replant a stand; they only debit cash and increment containment (`:345-408`).
2. **No enabling tool for `get_replant_advice` at the squeeze (Medium-High).** The dedicated read tool exists (`src/farmbench/tools/registry/observability.ts:1261-1290`, using `replantTriggered`/`replantEconomics` from `timing-curves.ts`) and `observe-alerts.ts:815-825` emits `enablingTool: 'get_replant_advice'`, but the playbook action does not invoke it.
3. **Escalated actions cost 1.5× with no extra effect (Medium).** `respondToIncident:334-335` charges more when late but applies the same containment fraction, so the agent pays a penalty without a distinct mechanism.

## How to fix

- Extend `applyPlaybookAssetEffect` (or add a dispatch in `respondToIncident`) so `file_claim` calls the insurance claim seam, `scout_stand` produces a scouting observation, and `replant_field` creates a real replant work order/stand update.
- Wire the squeeze's `get_replant_advice` action to the observability helper.
- Make escalation affect containment/loss, not just price.

Cross-refs: [[lat.md/runner-scripts#Emergency response playbooks]], [[lat.md/tool-catalog#Info, compliance, and systems]], [[lat.md/crops#Planting timing and weather losses]].
