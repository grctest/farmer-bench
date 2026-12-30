# Stage 4 — Incident response

## Scope

`open_incident`, `respond_to_incident`, and `get_incident_status`; verify exact playbook actions, cash costs, deadlines, containment, asset effects, one unmitigated-loss charge per missed deadline, and recovery after escalation.

## Run frame

Seed `1` (target), ruleset `standard`, opening scenario `createRun` (year 0, day 1, morning), horizon 365 days. Source-only; no dispatcher probe.

## Verdict

**Fully functional** as a wired loop (source-verified). All three tools are registered and callable, playbook action ids, costs and deadlines are published, actions settle once per incident behind a ledger once-key, containment is all-or-nothing, and `advanceIncidentsNight` posts a capped per-deadline unmitigated loss from the live Night pass. One Low defect exists in the deadline-key arithmetic (F-RF-09).

## Playbook table (`INCIDENT_PLAYBOOKS`)

| Kind | Deadline days | Loss / day (cents) | Actions (cost cents) |
|---|---|---|---|
| `barn_fire` | 1 | 45,000 | evacuate 4,000; call_fire_service 2,000; isolate_power 1,500 |
| `flood` | 2 | 22,000 | move_machinery 3,500; sandbag 2,500; pump 3,000 |
| `animal_escape` | 1 | 8,000 | check_fence 1,200; recover 2,200 |
| `chemical_spill` | 1 | 18,000 | contain 2,800; notify 600; clean_up 3,600 |
| `power_outage` | 1 | 12,000 | start_generator 1,800; check_cold_chain 1,400 |
| `hail` | 1 | 16,000 | scout_stand 900; file_claim 1,200; prepare_replant 1,500 |
| `wind` | 1 | 14,000 | scout_stand 900; secure_structures 1,600; file_claim 1,200 |
| `replant_squeeze` | 3 | 10,000 | get_replant_advice 600; order_seed 2,200; replant_field 3,200 |

Escalated incidents charge actions at `INCIDENT_LATE_COST_MULTIPLIER` (1.5×); maximum `MAX_INCIDENTS = 12`, `MAX_INCIDENT_ACTIONS = 8`, `MAX_UNMITIGATED_LOSSES = 4`.

## Evidence matrix

| Gate | Public tool (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `open_incident` (generated schema; `kind`/`incidentKind` from the 8 playbook ids) | `operations`, order 95.1, phase `M/A/E`; no prerequisite | `emergencyResponseToolEntries` | `openIncident` appends a bounded `IncidentState` and `INCIDENT_<KIND>` notice; id `INC-<year>-<day>-<seeded draw>`; cap `MAX_INCIDENTS` → `RECORD_CAP_EXCEEDED` | events engine auto-opens incidents from qualifying events with `{eventId, severity, deadlineTick}` | `extendedSystems.incidents[]`; `assertIncidentState` bounds length/ids/actions | `get_incident_status` lists incidents; `incidentAlerts` feeds observation alerts | none | `src/farmbench/engine/emergency-response.ts#openIncident`, `INCIDENT_PLAYBOOKS` | source-verified |
| Exposed | `respond_to_incident` (declared schema: `incidentId`/`incident_id`, `action`, `assetIds`/`asset_ids`) | `operations`, order 95.2, phase `M/A/E` | `emergencyResponseToolEntries` | `respondToIncident` charges action to `repairs`/`cash`, appends an action record, marks `contained` when all playbook actions are done; refuses repeats, unknown actions, and insufficient cash | — | `incident.actions[]`, `status`, `respondedByTick`; `MAX_INCIDENT_ACTIONS`; ledger once-key `settlement:incident-response:<id>:<action>` | result publishes remaining actions, deadline day, loss/day; alert names `respond_to_incident` | `repairs` debit / `cash` credit, once per action (prior posting reused if record dropped) | `src/farmbench/engine/emergency-response.ts#respondToIncident`, `incidentResponseOnceKey` | source-verified |
| Effective | Asset effects of playbook actions | — | — | `applyPlaybookAssetEffect`: `order_seed` adds 100 kg seed lot; `replant_field` resets a failed stand at `REPLANT_YIELD_FACTOR` (0.85) and needs the seed lot (`REPLANT_SEED_REQUIRED` otherwise); flood `move_machinery`/`sandbag` stamp `floodSafe`/`floodProtected` through next day | machinery/flood Night consumers read those stamps | `fields[].cropStand`, `inventory` seed lot, `machinery[].floodSafe`, `structures[].floodProtected` | REPLANT_SEED_REQUIRED notice names `order_input` | condition value flows to NAV | `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` | source-verified |
| Settled | `advanceIncidentsNight` | Night pass inside `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts`) | — | for each open/escalated incident with `elapsed > deadlineDays`, posts loss `lossPerDay × (1 − 0.75 × containment) × compoundFactor` (≤2) to `losses`/`cash`; sets `escalated`; caps at `MAX_UNMITIGATED_LOSSES` | `labor-system.ts#runNightDomainPasses` (night tick) | `lossCount`, `lossDeadlineKeys[]`, `lastLossAbsoluteDay`, `lossPosted`; `incidentLossOnceKey` prevents double-pay; `lossKeysDropped` disclosed | `INCIDENT` alerts from `incidentAlerts` publish deadline year/day and remaining actions | `losses` debit / `cash` credit once per deadline key | `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` | source-verified |
| Observable | `get_incident_status` (generated read schema) | `operations`, order 95.3, phase `*`, `readOnly: true` | `emergencyResponseToolEntries` | none | — | reads incidents | returns `incidents`, `alerts` (via `incidentAlerts`), `containmentPct`, `enablingTool: respond_to_incident` | none | `src/farmbench/engine/emergency-response.ts#incidentAlerts` | source-verified |
| Recoverable | `respond_to_incident` after escalation | `status === 'escalated'` is admitted; 1.5× cost | `respondToIncident` | any remaining playbook action can still be run (cost ×1.5); containment ends the loss accrual | next Night sees `contained` and stops losses | `status`, `actions`, `respondedByTick` | alert still shows remaining actions | postings as above | `INCIDENT_LATE_COST_MULTIPLIER` | source-verified |

## Trace notes

- **Auto-open from events.** `createEventSystem` maps triggered catalog events to incident kinds (`flood`, `fire`→`barn_fire`, `hail`, `wind`/`derecho`→`wind`, `replant_squeeze`, `power_outage`/storm outages) with `{eventId, severity, deadlineTick}` and a handoff notice (`src/farmbench/engine/events.ts`). That is the only producer of `severity`/`deadlineTick`; incidents opened through the tool have no descriptor.
- **One unmitigated loss per missed deadline.** `advanceIncidentsNight` uses a deadline-keyed once-key (`incidentLossOnceKey`) and heals a missing marker from the ledger if the record lost it; it stops after `MAX_UNMITIGATED_LOSSES` (4). Confirmed in source; no runtime probe.
- **Invariant bounds.** `assertIncidentState` (`src/farmbench/engine/state/invariants-extra.ts`) rejects > `MAX_INCIDENTS` records, empty/duplicate ids, unknown kinds, out-of-range `openedDay`, `actions.length > MAX_INCIDENT_ACTIONS` and non-boolean `lossPosted`.
- **Low defect.** The deadline key is `opened + deadlineDays × deadlineIndex` with `deadlineIndex = floor((elapsed − 1)/deadlineDays) + 1`, which for the first overdue Night is already index 2, so the key labels the *next* deadline rather than the missed one. It is unique per charge, so it does not double-pay or skip charges (F-RF-09).

## Findings touched

- F-RF-09 (Low).

## Not verified at runtime

- No probe exercised `open_incident` → `respond_to_incident` → Night loss on a fixed seed.

