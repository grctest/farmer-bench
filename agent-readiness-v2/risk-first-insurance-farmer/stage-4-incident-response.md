# Stage 4 — Incident response

Can the agent open an incident, execute playbook actions, and are costs/deadlines real rather than notice-only?

## Intended behavior (design docs)

`lat.md/runner-scripts#Emergency response playbooks` says emergencies are optional incidents with ordered actions, real costs and a single unmitigated-loss charge per missed deadline: `openIncident` opens with a high-severity notice, `respondToIncident` charges each action to `repairs` and marks containment once all actions are done, `advanceIncidentsNight` posts one `losses` charge for overdue open incidents, and `incidentAlerts` feeds `buildObservation`. Tools are `open_incident`, `respond_to_incident`, `get_incident_status` (`lat.md/tool-catalog#Crop and animal expansion`).

## What works now

- All three tools are registered with phases M/A/E (status `*` and read-only) and the fallback schema accepts `kind`/`incidentKind`, `incidentId`/`incident_id` and `action` (`src/farmbench/tools/registry/emergency-response.ts:17-88`).
- `INCIDENT_PLAYBOOKS` publishes five playbooks with explicit action costs and deadlines (`src/farmbench/engine/emergency-response.ts:15-80`).
- `openIncident` creates a bounded record and notice; `respondToIncident` validates kind/action, dedupes actions, checks cash, posts a balanced `repairs`/`cash` ledger entry and flips to `contained` when all actions are done (`:135-253`).
- `advanceIncidentsNight` posts exactly one `losses` charge for an overdue open incident and escalates it, and is wired into the Night labour pass (`:256-305`); `incidentAlerts` is merged into the observation (`:308-325`).
- Seed-1 probe: `open_incident { kind: 'barn_fire' }` → `OK` with an incident id; three `respond_to_incident` calls returned `contained: false, false, true`, each charging the published cost (4,000/2,000/1,500¢); `get_incident_status` returned `containmentPct: 100`, `alerts: 0` and the action ledger. No loss was posted because containment beat the deadline.

## What is broken or missing now

1. **Incidents are agent-initiated only (still-open).** No simulation event opens an incident. A `fire`/`flood` catalog event posts an `EVENT_*` notice and damages assets, but the agent must infer the mapping and call `open_incident` itself; the event alert does not name `open_incident` as an enabling tool, and `PROFIT_OPPORTUNITIES` omits it (stage 1, RF-8).
2. **Playbook steps are not a discovery payload (still-open).** `open_incident` returns only `{ incidentId, contained }` (`emergency-response.ts:176`) and `respond_to_incident` returns `{ incidentId, contained }` (`:251`); `get_incident_status` returns raw incident records (`registry/emergency-response.ts:77-85`). The remaining action ids (`evacuate`, `call_fire_service`, `isolate_power`, …) are only in `INCIDENT_PLAYBOOKS`, not in the tool results or descriptions.
3. **Deadlines are not in `Observation.deadlines` (still-open).** The builder covers obligations, scheduled items, contracts, insurance, certification, lease and compliance deadlines (`src/farmbench/engine/observe.ts:1319-1385`) but not `INCIDENT_PLAYBOOKS[kind].deadlineDays`; the agent sees only a generic high-severity incident alert and cannot tell how long it has before the single loss charge lands.

## Exact fixes

- Have `createEventSystem` open a matching incident when a fire/flood/breakdown event triggers, or add `enablingTool: 'open_incident'` to the event alert message.
- Return `remainingActions` (`id`, `label`, `costCents`) from `open_incident`, `respond_to_incident` and `get_incident_status`, sourced from `INCIDENT_PLAYBOOKS`.
- Add incident deadlines to `Observation.deadlines` with the charge amount (`lossPerDayCents`) and `enablingTool: 'respond_to_incident'`.

## Fixed-seed evidence (seed 1)

`open_incident { kind: 'barn_fire' }` → `OK`, incident `INC-0-1-816000`; three `respond_to_incident` calls charged 4,000/2,000/1,500¢ to `repairs` and returned `contained: true` on the third; `get_incident_status` showed three recorded actions, `status: contained`, `lossPosted: false`.
