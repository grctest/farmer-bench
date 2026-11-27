# Incidents

**Verdict: GUARDED (with discovery gaps)** — playbook costs, containment and a single unmitigated-loss charge are real and probe-confirmed; incidents are never opened by events and deadlines are not surfaced.

Design intent: `lat.md/runner-scripts#Scripted runs and runners#Emergency response playbooks` publishes five playbooks with ordered actions, costs, deadlines and one unmitigated-loss charge per missed deadline, wired through `openIncident`, `respondToIncident`, `advanceIncidentsNight` and `incidentAlerts`; tools are `open_incident`, `respond_to_incident`, `get_incident_status` (`lat.md/tool-catalog#Crop and animal expansion`).

## What the code does

- `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts:15`) has `barn_fire`, `flood`, `animal_escape`, `chemical_spill`, `power_outage` with `lossPerDayCents`, `deadlineDays` and action costs (e.g. barn_fire 45,000¢/day, deadline 1 day, actions 4,000/2,000/1,500¢).
- `openIncident` (`:135`) creates a bounded `IncidentState` and posts a `INCIDENT_<KIND>` notice; `respondToIncident` (`:181`) validates kind/action/id, dedupes actions, checks cash, posts a balanced `repairs`/`cash` entry, and flips to `contained` when every action is done (`:215-252`). `advanceIncidentsNight` (`:256`) is called on both hired and owner-only Night paths (`src/farmbench/engine/labor-system.ts:543`) and posts exactly one `losses` charge for an overdue open incident, then marks it `escalated`/`lossPosted` (`:268-294`). `incidentAlerts` (`:308`) feeds observation (`observe.ts:94,767`), and `incidentContainmentRate` (`:328`) is read-only telemetry.
- Tool surface: `src/farmbench/tools/registry/emergency-response.ts:17-88`. `open_incident` returns only `{incidentId, contained}` (`:176`); `respond_to_incident` only `{incidentId, contained}` (`:251`); `get_incident_status` returns raw records, alert count and `containmentPct` (`:77-85`). Playbook step ids and `deadlineDays` are not in any result or description.
- **No event opens an incident.** `createEventSystem` (`events.ts:75`) posts `EVENT_FIRE`/`EVENT_FLOOD` notices and damages structures/machines but never calls `openIncident`. No alert names `open_incident` as an enabling tool (`observe.ts:1583`).
- Incident deadlines are **not** in `Observation.deadlines`: `buildObservation` covers obligations, scheduled items, contracts, insurance, certification, lease and compliance (`observe.ts:796-827`), not `INCIDENT_PLAYBOOKS[kind].deadlineDays`.

## Runtime evidence (seed 1)

From `probe2-incidents.ts`:

- `open_incident {kind:'barn_fire'}` → `OK`, id `INC-0-1-816000`. Three `respond_to_incident` calls (`evacuate`, `call_fire_service`, `isolate_power`) → `contained: false, false, true`; cash `9,960,000 → 9,940,000 → 9,925,000`, total −7,500¢; `get_incident_status` → `containmentPct: 100`, `alerts: 0`, `lossPosted: false`.
- Missed-deadline case: `open_incident {kind:'chemical_spill'}`, then 5 days with no response → incident `status: 'escalated'`, `lossPosted: true`, `actions: []`. Ledger contains exactly **one** memo `"Unmitigated incident loss: chemical_spill"` (18,000¢); `get_incident_status` shows `alerts: 1`, `containmentPct: 50`. This confirms "one unmitigated-loss charge per missed deadline", not one per day.

This matches `agent-readiness-v2/risk-first-insurance-farmer/stage-4-incident-response.md` seed-1 evidence (barn_fire id `INC-0-1-816000`, 4,000/2,000/1,500¢, contained on third).

## Notices / actions / score effects

- Notices: `INCIDENT_<KIND>` at open; high-severity `incidentAlerts` while open/escalated.
- Actions: `open_incident`, `respond_to_incident`, `get_incident_status`; costs post to `repairs`, losses to `losses`.
- Score effect: direct NAV effect only (actions debit cash, missed deadlines debit 18,000–45,000¢). There is **no** incident-response grade: `incidentContainmentRate` is not referenced by `scoreFarmRun` or `deriveConductProfile` (grep: only `registry/emergency-response.ts:83`). Containing an incident is pure cost with no scored upside (see [scoring.md](scoring.md)).

## Classification and agent-readiness-v2 relevance

- **Guarded** for money/deadline mechanics; **partial** for discoverability.
- v2 `stage-4-incident-response.md` already records all three gaps (agent-initiated only, steps not a discovery payload, deadlines absent) with exact fixes. This audit independently reproduces them and adds that incident containment is also absent from score and conduct — the one dimension that would reward a "crisis farmer" for responding.
- `lat.md/runner-scripts#Emergency response playbooks` accurately describes money mechanics but should not imply incidents arise from events.
