# Findings and fixes — flood-machinery emergency farmer

Severity-ranked findings from a source-verified audit of the flood-emergency operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the tool registry/dispatcher, night settlement, and scoring. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on `src/**`, `tests/**`, and the process CWD for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No flood auto-opens an incident; `openIncident` has no production caller except the manual tool. | 1, 3 |
| F-02 | **Critical** | Flood response/settlement changes no asset: no machine relocation, no cold-store protection, no machinery/structure damage; only cash moves. | 1, 4, 6 |
| F-03 | **High** | `CALIBRATED_EXTREMES.major_flood` bands and `extremeEnabled` are dead code; docs claim they gate heavier scenarios. | 1, 2, 6 |
| F-04 | **High** | Flood is a seeded catalog event decoupled from rain; no floodwater state; `EVENT_MAGNITUDES.flood` never prices a flood and the Gamma rain generator is unused. | 2, 6 |
| F-05 | **Medium-High** | `advanceIncidentsNight` posts a single flat "per-day" loss once then locks `escalated`; no progressive worsening and no late response. | 5 |
| F-06 | **Medium-High** | Playbook action ids are undiscoverable through any tool result or description; agent must guess `move_machinery`/`sandbag`/`pump`. | 1, 3, 4 |
| F-07 | **Medium** | Containment is all-or-nothing; partial mitigation yields zero benefit; opening an incident can be worse than ignoring the flood. | 4, 7 |
| F-08 | **Medium** | No flood-risk, floodwater, at-risk-equipment, or cold-store exposure in observation; incident alerts carry no `enablingTool`. | 1, 2 |
| F-09 | **Critical** | No fixed seed is profitable and no flood-response driver exists; mitigation cannot move the score beyond tens of dollars. | 7 |
| F-10 | Info (works) | Tools registered and schema-exposed, real ledger/state mutations, Night wiring on both farm types, incident invariant, incident/event alerts, 1460-tick clock, dual-basis NAV. | all |

---

## F-01 — Critical — no flood auto-opens an incident

- **Evidence:** `openIncident` (`src/farmbench/engine/emergency-response.ts:135-178`) writes a real incident plus `INCIDENT_FLOOD` notice, but the only production caller is the `open_incident` tool handler (`src/farmbench/tools/registry/emergency-response.ts:35`). `createEventSystem` (`src/farmbench/engine/events.ts:84-288`) adds an `EventState` and notice for flood (`:127-142,210,227-236`) and never touches `extendedSystems.incidents`. `[[lat.md/events-markets#Events]]` describes events as rolled/staged/scored, but no event→incident handoff exists.
- **Effect:** a flood may set `trafficable = false`, cut physical quality ×0.7, and drown young stands in `agronomy.ts` (~`:779-790,1005-1010,1050-1060`), yet produces no incident, no escalation charge, and no `INCIDENT_FLOOD` notice unless the agent volunteers one. `open_incident flood` is also not gated on an actual flood, so reports can be fabricated or omitted freely.
- **Fix:** in `createEventSystem`, on flood onset call `openIncident(next, 'flood', clock, seed)` with the returned state; dedupe by event id (one open flood incident per `EventState.id`). Optionally reject manual `open_incident flood` when no flood is active/recent with a domain `PRECONDITION_FAILED`. Add a seeded test asserting exactly one flood incident + notice on flood onset.

## F-02 — Critical — flood mitigation and settlement change no asset

- **Evidence:** `respondToIncident` writes only `ledger`, `finance.cashCents`, and `extendedSystems.incidents` (`emergency-response.ts:240-251`); `advanceIncidentsNight` writes the same three (`:296-304`). Neither reads/writes `machine` or `structures`. `MachineState` (`src/farmbench/engine/state/land-state.ts:28-60`) has no location/elevation field so `move_machinery` (`:31-35` of the playbook) cannot move anything; `StructureState` (`src/farmbench/engine/state/storage-state.ts:9-24`) has no cold-store or flood-protection field so `sandbag` protects nothing. `createEventSystem` damages structures only for `fire` and machines only for `breakdown` (`events.ts:181-226`). There is no `coldStore` symbol anywhere in `src/`.
- **Effect:** the persona's entire edge — move equipment, sandbag cold stores — is a bookkeeping entry with no physical consequence. NAV's `machinery` and `structures` buckets (`scoring.ts:180-225`) are untouched by floods.
- **Fix:** add location/exposure fields to the machine and structure seams; make each playbook action take a target and set `floodSafe` / `floodProtected`, reduce floodwater, or shorten the event; on flood onset and each overdue Night, apply condition/resale debits to still-exposed assets via `eventLossCents`, reversed by completed actions. Add an exposed-vs-protected NAV counterfactual test.

## F-03 — High — calibrated flood extremes are dead code

- **Evidence:** `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:232-306`) and `extremeEnabled` (`:320-325`) have no production callers; references are limited to `tests/unit/engine/calibrated-weather.test.ts:8,113` and `scripts/calibration-report.ts:32,972`. `[[lat.md/events-markets#Events]]` states these gate heavier scenarios — false in the shipped tree. The live flood uses `duration_ticks: 12` and a flat 0.7 quality factor instead of the declared `lowlandYieldLoss: [1,1]` / `zeroTrafficabilityDays: [14,21]` bands.
- **Fix:** wire `extremeEnabled` into `createEventSystem`/run config and use `extremeSeverityMidpoint`/`extremeAnnualProbability` to set the event's duration and impact; or delete the table and correct `[[lat.md/events-markets#Events]]`. Either way add a test that the live flood honors the calibrated band.

## F-04 — High — flood is decoupled from weather and magnitude is unused

- **Evidence:** the flood event is a catalog roll (`src/farmbench/catalog/data/events/events.json:50-57`, p=0.05, 12 ticks) with no rainfall input. `dailyWeather` (`weather.ts:103-148`) uses monthly normals with `RAIN_INTENSITY_MEAN = 1.28` (`:92`) and at most ×1.45 from the wet regime (`:608-648`); there is no floodwater/inundation state. `gammaPrecipMm`/`PRECIPITATION_GAMMA` (`calibrated-weather.ts:143-181`) are re-exported by `weather.ts:9-12` and tested but unused by the live generator. `EVENT_MAGNITUDES.flood` (`events-breadth.ts:23`) feeds `eventMagnitude` (`:49-55`) → `eventLossCents` (`:109-121`), whose production callers are `events.ts:148-153` (fire only) and `non-crop-insurance.ts:487`; no flood loss uses it. `EVENT_MAGNITUDE_CEILING` (`:58`) has no caller.
- **Fix:** drive flood onset from a bounded 48-hour rain/depth accumulator using `gammaPrecipMm`; apply `eventLossCents` with the flood magnitude band to any priced flood loss; add a fixed-seed assertion that flood-producing rain occurs and yields a magnitude-consistent loss.

## F-05 — Medium-High — nightly progression is one-shot and irreversible

- **Evidence:** `advanceIncidentsNight` guards on `!incident.lossPosted` and `elapsed <= profile.deadlineDays` (`emergency-response.ts:268-274`), posts once, then sets `status: 'escalated', lossPosted: true` (`:276-293`). `respondToIncident` rejects non-`open` incidents (`:191-193`). The function is correctly wired via `labor-system.ts:546` on both owner-only (`:598`) and crewed (`:943`) farms.
- **Effect:** "lossPerDayCents" is a flat one-time $220; a 100-day flood costs the same as a 3-day one, and late response is impossible.
- **Fix:** either rename to `flatLossCents` or charge every overdue Night while `open`; allow response on `escalated` with a higher late cost; make escalation degrade exposed assets; publish `deadlineDay`/`daysOverdue` in alerts.

## F-06 — Medium-High — playbook actions are undiscoverable

- **Evidence:** `open_incident` returns `{ incidentId, contained }` (`emergency-response.ts:176`), `respond_to_incident` returns `{ incidentId, contained }` (`:251`), `get_incident_status` returns raw incidents with completed actions only (`registry/emergency-response.ts:77-85`). The ids `move_machinery`/`sandbag`/`pump` exist only in `INCIDENT_PLAYBOOKS` (`emergency-response.ts:30-38`); neither tool description lists them, and the schema fallback only exposes generic `action` (see `input-schema-fallbacks.json`).
- **Fix:** return `remainingActions`, `deadlineDay`, `lossPerDayCents`, and `enablingTool:'respond_to_incident'` from all three tools; print action ids in descriptions; include them in `incidentAlerts` messages.

## F-07 — Medium — all-or-nothing containment inverts the incentive

- **Evidence:** `contained = actions.length >= profile.actions.length` (`emergency-response.ts:215`); no partial-credit branch exists. Full mitigation costs $90, an unmitigated open incident costs $220 once (`:26-39`), and no incident costs $0 because nothing auto-opens one (F-01).
- **Effect:** an agent that opens an incident but only moves machinery and sandbags (2 of 3 actions) still eats the full $220; ignoring floods entirely is cheaper than imperfect response.
- **Fix:** weight containment by completed actions and scale the loss accordingly; make flood onset auto-open incidents (F-01) so "do nothing" carries the $220 + asset damage.

## F-08 — Medium — no flood-risk or at-risk-asset observation

- **Evidence:** `FieldObservation`/`buildObservation` have no floodwater, rain-accumulator, flood-risk, or asset-exposure fields; `incidentAlerts` (`emergency-response.ts:308-325`) has no `enablingTool`; event alerts use only `event.name` (`observe.ts:886-892`). `CALIBRATED_EXTREMES.major_flood` declares a 48-hour inundation trigger that has no observable counterpart.
- **Fix:** add the flood/inundation seam and at-risk asset ids to `FieldObservation`, and a `floodAlerts()` source in `buildObservation` with `enablingTool:'open_incident'` / `'respond_to_incident'`, as detailed in Stage 1.

## F-09 — Critical — unprofitable seed and no flood strategy regression

- **Evidence:** `docs/reference/scripted-year-baseline.json` records −$56,345.94 / −$51,003.25 / −$49,287.78 for seeds 1/2/3, all `profitable:false`; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor. No flood-response driver exists in [[lat.md/runner-scripts#Scripted farm driver]].
- **Fix:** add a `flood_response` scenario publishing score bands and a neglect-vs-mitigation NAV counterfactual; enforce a profitability floor after economic calibration; re-probe with `--seed 1` once runtime is available.

## F-10 — Info (verified working, no fix required)

- Tool registration and reachability: `registry.ts:30,155`; `registry/emergency-response.ts:17-88` (phases `M/A/E` and `*` read-only); fallback schemas expose `kind`/`incidentKind`, `incidentId`/`incident_id`, and `action` (`input-schema-fallbacks.json`). [[lat.md/tool-domains#Schema fallbacks]]
- Real state/settlement: `openIncident` (`:135-178`), `respondToIncident` (`:181-253`) with balanced `repairs`/`cash` postings, `advanceIncidentsNight` (`:256-305`) with `losses`/`cash` postings and `finance.cashCents` recomputation.
- Night wiring on both farm types (`labor-system.ts:546,598,943`); incident invariant (`invariants-extra.ts:1372-1392`, hub `invariants.ts:48`); incident alerts in `buildObservation` (`observe.ts:113,943`); event alerts (`:881-892`).
- Clock 1460 ticks/year (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis NAV (`scoring.ts#scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]).

## Recommended fix order

1. **F-01, F-02** — make floods auto-open incidents and give response actions real asset effects; without these the loop does not exist.
2. **F-04, F-03** — make floodwater follow weather and make the calibrated extreme bands live, so the hazard is measurable and correctly sized.
3. **F-05, F-07** — make nightly loss progressive and partially mitigable, with a recoverable escalation path, so timing decisions matter.
4. **F-06, F-08** — expose playbook ids, deadlines, flood risk, and at-risk assets through tool results and `buildObservation`, so an agent can perceive and act.
5. **F-09** — add a flood-response driver/counterfactual, rebalance economics, enforce a profitability floor, and re-run this audit with a working runtime.
6. **F-10** — preserve the working plumbing and add regression tests alongside each fix.
