# Stage 4 — Mitigation

Can the agent move machines and sandbag cold stores, and does it mutate state? **Partly.** `respondToIncident` is a genuine transactional mutation — it posts a balanced ledger entry, debits cash, records the action, and can flip the incident to `contained` — but the playbook actions are pure cost lines. They do **not** relocate a machine, lower floodwater, or protect any structure or cold store. There is no `coldStore` concept in the codebase.

## What works

- `respondToIncident` validates incident id, `open` status, playbook action id, duplicate actions, the `MAX_INCIDENT_ACTIONS = 8` cap, and `cashCents >= step.costCents` (`src/farmbench/engine/emergency-response.ts:181-205`). On success it appends an `IncidentActionRecord` with year/day/cost and marks the incident `contained` when `actions.length >= profile.actions.length` (`:206-220`). This is real state mutation.
- Settlement is balanced and audit-visible: `postLedgerEntry` debits `repairs` and credits `cash` for the action cost, and `finance.cashCents` is recomputed from `accountBalanceCents(ledger, 'cash')` (`emergency-response.ts:221-252`). [[lat.md/finance#Ledger]]
- The `respond_to_incident` tool is exposed at phase `M/A/E` with `incidentId`/`incident_id` and `action` in its fallback schema (`src/farmbench/tools/registry/emergency-response.ts:42-66`; `src/farmbench/tools/input-schema-fallbacks.json`, key `tools.respond_to_incident`). [[lat.md/tool-catalog#Info, compliance, and systems]]
- `get_incident_status` returns the full incident records (including completed `actions`), the alert count, and `containmentPct` (`emergency-response.ts#incidentContainmentRate:328-335`; `registry/emergency-response.ts:68-87`), so the agent can verify progress.
- For the flood playbook, full containment costs $35 + $25 + $30 = $90 versus a $220 missed-deadline loss — so, once an incident exists, responding fully is economically rational by $130. Containment progress itself is real and settles.

## What is broken or missing for an AI agent

- **F-02 (critical) — mitigation changes no physical asset.** `respondToIncident` posts a cost and writes an action record; it never reads or writes `state.machinery` or `state.structures` (`emergency-response.ts:206-252`). `MachineState` (`src/farmbench/engine/state/land-state.ts:28-60`) has no location/elevation/"high ground" field, so `move_machinery` cannot move anything. `StructureState` (`src/farmbench/engine/state/storage-state.ts:9-24`) has only `condition`/`resaleValueCents`/bin-prep fields, so `sandbag` cannot mark a cold store protected. By contrast, `createEventSystem` really zeroes machine condition on `breakdown` and reduces structure condition on `fire` (`src/farmbench/engine/events.ts:181-226`) — flood has no such branch.
- **No hydraulic coupling.** `pump` does not reduce any floodwater or event duration; the flood `EventState.expiresAtTick` (`events.ts:135`) is fixed at roll time. Mitigation cannot shorten the 0.7 quality penalty or the drown-kill gate in `agronomy.ts` (~`:1005-1010`, `:1050-1060`).
- **F-06 — action ids are undiscoverable.** `open_incident` returns only `{ incidentId, contained }` (`emergency-response.ts:176`), `respond_to_incident` returns only `{ incidentId, contained }` (`:251`), and `get_incident_status` returns raw records with completed actions only (`registry/emergency-response.ts:77-85`). The strings `move_machinery`, `sandbag`, `pump` appear only in `INCIDENT_PLAYBOOKS` (`emergency-response.ts:30-38`); neither tool description lists them. An agent must guess exact ids or read source/docs.
- **F-07 — all-or-nothing containment.** `contained` requires every playbook action (`actions.length >= profile.actions.length`, `:215`). A persona that only "moves machinery and sandbags stores" leaves the incident `open`, forfeits all benefit, and still eats the $220 nightly loss. There is no partial credit, no per-action loss reduction, and no `enablingTool` on the rejection data.

## How to fix

1. Extend `respondToIncident` with state effects keyed by action id: `move_machinery` sets a `floodSafe`/`relocated` flag (and location) on vulnerable machines; `sandbag` sets `floodProtected: true` on named cold-store structure ids passed in args; `pump` reduces a floodwater depth accumulator / shortens the active flood event.
2. Make loss avoidance proportional: compute containment from completed action count (e.g., weight each action by cost or severity) and reduce `advanceIncidentsNight` loss by that fraction, so partial mitigation pays.
3. Return `remainingActions`, `deadlineDay`, `lossPerDayCents`, and `enablingTool:'respond_to_incident'` from `open_incident`/`respond_to_incident`/`get_incident_status`; list action ids in tool descriptions.
4. Add tests asserting that a machine is flagged safe after `move_machinery`, a cold store after `sandbag`, and that a partially mitigated incident posts less loss than an untouched one.

## Evidence

Source-verified: `emergency-response.ts:15-39,181-253,328-335`; `registry/emergency-response.ts:42-87`; `input-schema-fallbacks.json` key `tools.respond_to_incident`; `land-state.ts:28-60`; `storage-state.ts:9-24`; `events.ts:181-226`; `agronomy.ts:1005-1010,1050-1060`; `finance.ts#postLedgerEntry` via `emergency-response.ts:10,221-247`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
