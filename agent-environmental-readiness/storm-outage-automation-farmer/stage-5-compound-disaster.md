# Stage 5 — Compound disaster

The question: do storm campaigns add real outage steps, and is there a storm-outage playbook the agent can follow? **The data exists, the wiring does not.** `COMPOUND_DISASTER_CAMPAIGNS` lists `power_outage` steps and `INCIDENT_PLAYBOOKS.power_outage` is a real, priced playbook, but no storm ever opens an incident and no tick consumes the campaign steps.

## What works

- `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather.ts:1002-1064`) defines two campaigns: `derecho_recovery` (derecho → `power_outage` at offset 0 for 3 days, severity 0.8, note "grain fans, wells and shop tools lose power", then flood and price spike; `:1005-1038`) and `wet_spring_chain` (flood → fuel shortage → `power_outage` at offset 3 for 3 days, severity 0.6, `:1039-1063`). `compoundDisasterSchedule` (`:1067-1097`) resolves chronological windows and `activeCompoundDisasters` (`:1100-1111`) filters active steps — both are deterministic and bounded. [[lat.md/weather#Climate regimes]]
- `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts:15-80`) includes `power_outage` with `lossPerDayCents: 12_000`, `deadlineDays: 1`, and response actions `start_generator` ($1,800) and `check_cold_chain` ($1,400) (`:63-79`). This is the storm-outage playbook the persona expects.
- The incident machinery is real: `openIncident` (`:135-178`) records a high-severity notice; `respondToIncident` (`:181-253`) checks funds, posts a ledger debit/credit, and marks the incident `contained` when all actions are done; `advanceIncidentsNight` (`:255-305`) posts a one-time unmitigated `lossPerDayCents` charge to an overdue open incident. It is wired into the always-run Night domain pass (`src/farmbench/engine/labor-system.ts:546`), and `incidentAlerts`/`incidentContainmentRate` (`:307-335`) feed reads.
- Tools are exposed: `open_incident`, `respond_to_incident`, `get_incident_status` in `src/farmbench/tools/registry/emergency-response.ts:17-88`; `open_incident` accepts `kind:'power_outage'` and `respond_to_incident` accepts `action:'start_generator'`.

## What is broken or missing for an AI agent

- **F-07 — campaign outage steps never become grid state.** Caller traces: `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule` and `activeCompoundDisasters` are referenced only inside `weather.ts` (`:1002,1067,1080,1100,1104,1108`); there is no tick-system caller and no tool in `src/farmbench/tools/**` registers a campaign or reads its steps. A `derecho_recovery` campaign therefore never calls `reportGridOutage`, and its 3-day `power_outage` step has zero gameplay effect.
- **F-02 — storms never open the `power_outage` incident.** `openIncident` has exactly one production caller — the `open_incident` tool (`registry/emergency-response.ts:35`). Neither `events.ts#reportGridOutage` (`:266`) nor any weather/storm system opens a `power_outage` incident, so the $12,000/day unmitigated loss and the two response actions never trigger from a storm. An agent can only volunteer an incident manually, which *creates* a liability rather than responding to one.
- **Severity/duration unused.** The `power_outage` steps carry `durationDays: 3` and `severity: 0.8/0.6` (`weather.ts:1017-1021,1056-1060`), but nothing maps them to `MAX_OUTAGE_DAYS` (`power-system.ts:26`) or to `reportGridOutage`'s `days` argument. [[lat.md/weather#Climate regimes]] presents these as scheduled multi-hazard crises; in code they are inert annotations.
- **Playbook vs. power seam are two unconnected systems.** `respond_to_incident action:'start_generator'` charges $1,800 and records a playbook action (`emergency-response.ts:181-253`), but never calls `installGenerator`, sets `autoTransfer`, or adds fuel. Real continuity still depends entirely on `buy_automation` (`automation-assets.ts:262-273`). An agent following the playbook faithfully gains no backup power.

## How to fix

1. Add a campaign tick system (or extend `createClimateSystem`) that starts a selected campaign on a seeded day, calls `activeCompoundDisasters`, and for each active `power_outage` step calls `reportGridOutage(state, Math.min(MAX_OUTAGE_DAYS, step.durationDays))` once, recording the campaign id as the cause.
2. In the same path call `openIncident(state, 'power_outage', clock, seed)` so the playbook and its loss deadline activate automatically; expose `start_compound_disaster` / `get_compound_disaster_status` tools.
3. Make `respond_to_incident('start_generator')` call `installGenerator` (or a generator-swap function) so the playbook action and the real power seam converge; keep `check_cold_chain` as the herd-work fridge read.
4. Add a seeded integration test asserting a `derecho_recovery` campaign yields a `power_outage` incident, three grid-down nights, and a `contained` incident after the two actions.

## Evidence

`weather.ts:1002-1111`; `emergency-response.ts:15-80,135-305`; `registry/emergency-response.ts:17-88`; `labor-system.ts:546`; `events.ts:266`; `power-system.ts:26,103-122`; `automation-assets.ts:262-273`. Runtime probe unavailable (environment EIO), see folder README.
