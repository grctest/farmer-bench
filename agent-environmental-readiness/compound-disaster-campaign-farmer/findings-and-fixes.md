# Findings and fixes — compound-disaster-campaign farmer

Severity-ranked findings from a source-verified audit of the wind→hail→flood→replant-squeeze operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the event catalog, tool registry, Night passes, observation builder, and schema fallbacks. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on many `src/**` files and on every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Scheduled compound-disaster campaign helpers are dead code; the persona's wind→hail→flood→replant-squeeze campaign does not exist (no hail/wind/replant step kind). | 1–3, 6 |
| F-02 | **Critical** | `compoundEventFactor` has no callers; overlapping hazards never amplify. | 4 |
| F-03 | High | No campaign schedule or active-stage observation/tool; `get_climate` is regime-only, `buildObservation` has no campaign branch. | 1, 2 |
| F-04 | High | Hazards are independent stochastic catalog events, not a staged sequence; no driver/scenario schedules the campaign. | 2, 3 |
| F-05 | Medium-High | Playbooks are real and settle cash but are agent-declared only, lack hail/wind/replant kinds, and do not mitigate crop damage. | 5 |
| F-06 | Medium | Magnitude reporting is descriptive only; compound kinds lack magnitude bands; kill gates are exclusive; event-summary aliases are dead/duplicate. | 3, 4, 7 |
| F-07 | Medium | No time-bounded replant squeeze; generic `failed`-stand gate, advisory-only economics, no emerged-population trigger. | 6 |
| F-08 | **Critical** | No fixed seed is profitable; no compound-disaster driver; campaign play cannot move NAV. | 7 |
| F-09 | Info (works) | Hazard effects when events fire, playbook ledger/Night wiring, event magnitude tools, schema fallbacks, 1460-tick clock, dual-basis scoring. | all |
| F-10 | Info (environment) | Fixed-seed runtime probes not reproducible under injected EIO; findings are source-verified + committed artifact. | all |

---

## F-01 — Critical — compound-campaign tech tree is dead; persona's campaign absent

- **Evidence:** `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS:1002-1064`), `compoundDisasterSchedule` (`:1067-1097`), `activeCompoundDisasters` (`:1100-1111`) are referenced only inside `weather.ts` (`:1080`, `:1104`, `:1108`). The two registered campaigns are `derecho_recovery` (`derecho → power_outage → flood → price_spike`, `:1005-1038`) and `wet_spring_chain` (`flood → fuel_shortage → power_outage`, `:1039-1063`). `CompoundDisasterKind` (`:974-981`) has no `wind`, `hail`, or `replant_squeeze`. `createStandardSystems` (`systems.ts:139-165`) and `createClimateSystem` (`:144`) never touch them.
- **Effect:** no seeded year has a campaign; the agent cannot watch for its stages; the persona's edge is inert. [[lat.md/weather#Climate regimes]] describes these helpers as if live.
- **Fix:** add a `campaign` seam to state and a `startDisasterCampaign(campaignId, startDay)` writer invoked by the climate Night tick; call `activeCompoundDisasters(...)` each Night and persist active steps; extend the kind union with `hail`/`wind`/`replant_squeeze` and add a `wind_hail_flood_replant` campaign with offset-encoded stages and a bounded replant window; route steps into real effects rather than leaving them descriptive.

## F-02 — Critical — `compoundEventFactor` is uncoupled

- **Evidence:** `compoundEventFactor(activeCount)` (`src/farmbench/engine/events.ts#compoundEventFactor:413-419`) has no caller anywhere in `src/`; only its definition exists. `createEventSystem` (`events.ts:78-260`) assembles `triggered` (`:130-133`) without any active-count or factor. `agronomy.ts:1002-1018` multiplies hail/flood quality factors but never applies a compound multiplier, and the kill chain (`:1045-1106`) is `if/else if`, so one `deathCause` wins.
- **Effect:** overlapping hazards are counted independently, multiplied incidentally, or ignored — never amplified by the published 1.25/1.5/×2 curve. [[lat.md/events-markets#Events]]
- **Fix:** in `createEventSystem`, compute concurrently active events and call `compoundEventFactor(activeCount)`; persist `compoundFactor` on active `EventState` rows; feed it into `agronomy.ts:1002-1117` quality/kill math and `eventLossCents` (`events-breadth.ts:109-121`); publish `activeHazardCount`/`compoundFactor` in observation.

## F-03 — High — no campaign orientation surface

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) has ~30 alert sources (`:936-972`) but no campaign/disaster branch; active events are generic (`:881-891`). `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1617-1640`) returns regime/history only. `get_events`/`get_events_summary` (`src/farmbench/tools/registry/events.ts#eventsToolEntries:18-88`) return independent event rows via `summarizeEventBreadth` (`events-breadth.ts:139-160`). No tool named for campaigns/disasters exists.
- **Effect:** an agent cannot see the schedule, active stages, or that two hazards overlap before the season is lost. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tools#Observations]]
- **Fix:** expose campaign schedule + active stages through `get_climate` and a new `get_disaster_campaign`/`active_disasters` read tool; add `campaignAlerts()` to `buildObservation` with `enablingTool` to the playbook/replant tools; add `campaignId`/`activeStage`/`compoundFactor` to `FieldObservation` and event summary rows.

## F-04 — High — hazards drawn independently; nothing schedules a sequence

- **Evidence:** `createEventSystem` rolls each catalog event from `annual_probability` (`events.ts:97-130`); `src/farmbench/catalog/data/events/events.json` gives `hail` p=0.08/dur 2 ticks, `flood` p=0.05/dur 12 ticks. `SCENARIO_FAMILIES` labels "Compound storm exposure"/"Compound bad year" (`scenario-library.ts:248,357`) are mapped to existing stress scenarios, not schedules. `LIFECYCLE_DRIVERS` (`lifecycle-drivers.ts:36-90`) has no compound driver.
- **Effect:** no wind→hail→flood→replant chain exists in a seeded run; stage progression checks cannot pass.
- **Fix:** create campaign steps in state on their scheduled days (or annotate matching catalog events with `campaignId`/`stageIndex`) and register a `compound_disaster_year` lifecycle driver/scenario that schedules the fixed-seed campaign.

## F-05 — Medium-High — playbooks real but disconnected from hazards

- **Evidence:** `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS:15-80`) has five kinds — none is hail/wind/replant. `openIncident` is called only by `open_incident` (`registry/emergency-response.ts:21-41`); the `hail`/`flood` kill gates (`agronomy.ts:1065-1071`, `:1058-1064`) never open one. `respondToIncident` posts costs and status only (`:180-253`); no action mitigates crop quality. The campaign's `power_outage` step (`weather.ts:1017-1022`) never opens the matching playbook; `events.ts:263-278` only prints a generator-buying notice.
- **Effect:** playbooks are usable cash-accounting tools, but not a hazard-response loop; scouting/claims/replanning are absent. [[lat.md/runner-scripts#Emergency response playbooks]]
- **Fix:** bridge hazard/campaign activation to `openIncident` and attach incident ids to alerts with `enablingTool:'respond_to_incident'`; add `hail`/`replant_squeeze` playbook kinds whose actions call real seams (scouting work order, insurance claim, `plant_field replant:true`); make at least one action change a field tolerance read by `agronomy.ts:1002-1018`.

## F-06 — Medium — magnitude descriptive; dead duplicates

- **Evidence:** `eventMagnitude` (`events-breadth.ts:49-55`) and `EVENT_MAGNITUDES` (`:15-45`) lack bands for `derecho`, `power_outage`, `fuel_shortage` (fallback `:54`), and `summarizeEventBreadth` (`:139-160`) explicitly reports no causality. `eventLossCents` is used only for `fire` repairs (`events.ts:147-162`). `events.ts:321-325` defines three unused aliases (`summarizeEvents`, `buildEventSummary`, `buildEventSummaries`) of `summarizeRecordedEvents`; `EVENT_MAGNITUDE_CEILING` (`:58`) is exported but not enforced at the magnitude sites.
- **Effect:** magnitudes are report-only; no amplification or loss is derived from them for this persona; dead aliases inflate the API surface. [[lat.md/events-markets#Event magnitude and breadth]]
- **Fix:** add bands for all campaign kinds; pipe `compoundFactor` into `eventLossCents` and settlement; delete or consolidate the aliases; enforce the ceiling in `eventMagnitude`.

## F-07 — Medium — no time-bounded replant squeeze

- **Evidence:** `registry-work-order-planting.ts:131-137` rejects replant with `FIELD_OCCUPIED` unless `stage === 'failed'`; `REPLANT_REQUIRED` (`:137-161`) is the only caller of `replantEconomics` and carries no `enablingTool`. `weather.ts:974-981` has no `replant_squeeze` step; `wet_spring_chain` only names a squeeze in prose (`:1041`). No emerged-population state exists (heavy-rain F-02). [[lat.md/crops#Planting timing and weather losses]]
- **Effect:** a thinned-but-living stand after hail is not actionable; there is no dated window or quantified decision; yield consequence is not campaign-bound.
- **Fix:** add the `replant_squeeze` stage with persisted window and observation alert; add emerged-population state and trigger; widen the gate to `failed || replantRecommended`; add `get_replant_advice` and echo replant decisions in harvest reconciliation.

## F-08 — Critical — profitability and scoring are cosmetic for this lens

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor and uncalibrated fixed costs/yield. No compound driver/scenario exists (F-04). Counterfactual helpers (`src/farmbench/validity/counterfactual.ts#labelCounterfactualExperiment`) are unused for this seam.
- **Effect:** even correct campaign play cannot be shown to beat a naive planter; the persona's profit goal is unattainable/unmeasurable.
- **Fix:** ship a `compound_disaster_year` driver with a published score band; add campaign-vs-control and response-vs-ignore counterfactuals asserting NAV deltas; rebalance economics and enforce a floor in `scripts/check-reference-year.ts` and V-gates. [[lat.md/validity#Calibration and performance]]

## F-09 — Info (verified working, no fix required)

- `get_field_status` (`registry/observability.ts:94`), `get_fields` (`registry/observe.ts:278`), `get_weather_forecast` (`:412`), `get_climate` (`advanced-systems.ts:1617`), `get_events`/`get_events_summary` (`registry/events.ts:18-88`), `get_incident_status` (`registry/emergency-response.ts:70-87`) are registered and assembled (`registry.ts:121,155,180`).
- Real hazard effects exist when their independent events fire: hail/flood quality factors and kill gates (`agronomy.ts:779-788,1002-1117`), hail swath geometry (`weather.ts:740-788`), flood trafficability block (`agronomy.ts:790-793`).
- Playbook settlement is real: `openIncident`/`respondToIncident`/`advanceIncidentsNight` (`emergency-response.ts:135-305`), Night wiring (`labor-system.ts:8,546`), alerts (`observe.ts:113,943`), caps and validation (`:86-94`).
- Schema fallbacks expose the incident args (`input-schema-fallbacks.json`: `kind`/`incidentKind`, `incidentId`/`incident_id`; `input-schema-fallbacks.ts:253-267`).
- 1460-tick clock (`clock.ts:20`, `calendar.ts:8`), dual-basis scoring (`scoring.ts#scoreFarmRun`), standard/ruleset separation ([[lat.md/architecture#Rulesets and comparability]]), and bounded notice/incident caps.

## F-10 — Info (environment) — runtime probes not reproducible

- Every available `bun` binary failed with injected `Input/output error`/EIO (`node_modules/.bin/bun`, `/workspace/.tools/bun`, `/home/opencode/bun`); `farmbench --help` exited 127. Many `src/**` and `lat.md/**` reads required retry loops. No live provider was invoked.
- Findings are therefore source-verified with exact file/symbol/line citations plus the committed reference artifact; this is a tooling limitation of the audit environment, not a FarmBench defect. Once runtime is available, rerun the stage 1–7 probes on seed 1 and the counterfactuals in F-08.

## Recommended fix order

1. **F-01, F-02** — make a campaign actually scheduled and make overlapping hazards amplify (without these the loop cannot exist).
2. **F-03, F-04** — persist and expose campaign schedule/active stages through tools and observation; register a seeded compound-disaster driver.
3. **F-05, F-07** — bridge hazards to playbooks and add the time-bounded replant squeeze with a real population trigger and actionable economics.
4. **F-06** — give every campaign kind a magnitude, route compounding into loss/settlement, remove dead aliases.
5. **F-08** — publish a compound-disaster score band, add response/ignore counterfactuals, rebalance economics and enforce a profitability floor; verify on seed 1 when runtime probes work (F-10).
