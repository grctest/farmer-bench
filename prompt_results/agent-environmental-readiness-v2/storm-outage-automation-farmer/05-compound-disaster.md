# Stage 5 - Compound disaster

Question: do storm campaigns add real outage steps, and is there a storm-outage playbook?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Campaigns are declared with outage steps.** `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather-compound-disasters.ts:37-98`) includes `derecho_recovery` (derecho, power_outage 3 days, flood, price spike), `wet_spring_chain` (flood, fuel shortage, power_outage) and `hail_replant_squeeze` (hail, wind, ...).
- **Campaign steps become events.** `activeCompoundDisasters` returns active steps for a day (`weather-compound-disasters.ts:247-259`), and `createEventSystem` materialises them as events (`src/farmbench/engine/events.ts:898-916`), mapping `power_outage` through `CAMPAIGN_STEP_EVENT_IDS` (`:740-750`).
- **The power step reaches the grid.** `power_outage` is in `GRID_OUTAGE_EVENT_IDS` (`events.ts:426-430`) and the outage loop calls `reportGridOutage` (`:1145-1156`), so the grid is cut (the prior F-01 is resolved).
- **A grid-outage incident playbook exists.** `INCIDENT_PLAYBOOKS.power_outage` (`src/farmbench/engine/emergency-response.ts:88-103`) has a label, a 12,000 c/day unmitigated loss, a 1-day deadline and two actions (`start_generator`, `check_cold_chain`); incidents opened in the events system are handed off with a notice (`events.ts:1100-1143`), and unmitigated losses are posted at Night behind once keys (`emergency-response.ts:607-720`).
- **The storm playbooks for hail and wind are real** (`emergency-response.ts:106-138`) and their `file_claim`/`secure_structures` actions are recorded and priced.

## What is broken or missing

1. **The campaign's declared outage duration is ignored.** The outage loop calls `reportGridOutage(base, stormOutageDays('storm', severity) ?? GRID_OUTAGE_DAYS, ...)` (`events.ts:1147-1156`), so a `power_outage` step is `ceil(severity * 4)` days from its severity, not its `durationDays` (e.g. 3). A `derecho` step and a `power_outage` step on the same day collide: the second report returns `ALREADY_OUT` and is dropped (`power-system.ts:275-288`). SOA-04.
2. **The `power_outage` playbook's `start_generator` action changes no power state.** `applyPlaybookAssetEffect` (`emergency-response.ts:188-286`) handles replant, flood and cold-chain actions but has no `power_outage`/`start_generator` branch, so the action only records a row and charges 1,800 c - the generator is not started, fuel is not consumed and the grid stays down. The real path is `refuel_generator`/`buy_automation`. SOA-05.
3. **`check_cold_chain` marks every structure as a cold store.** The same function sets `coldStore: true` on all structures for 1,400 c (`emergency-response.ts:274-283`), which is indiscriminate and can change cold-storage grading and flood factors for unrelated buildings.
4. **No campaign-specific playbook.** `derecho_recovery` opens generic `wind`/`hail`/`power_outage` incidents rather than one campaign playbook with ordered steps.

## Fixes

- For campaign steps, derive outage days from the step (`durationDays`, bounded by `MAX_OUTAGE_DAYS`) and pass `extend: true` when the grid is already down, keeping the larger remaining count (or deduplicate steps per day).
- Add a `power_outage`/`start_generator` branch that calls the generator start path (or hands off to `refuel_generator` with the fuel quote) and make the action's effect visible in the result.
- Limit `check_cold_chain` to structures that actually hold cold-chain product (or return the list it touched), rather than stamping every structure.
- Consider one campaign playbook keyed by campaign id, with each step's action list.
