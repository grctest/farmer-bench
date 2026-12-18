# Findings and fixes - compound disaster campaign (re-audit)

Severity-ranked. Evidence labels: **source-verified** (read in current `src/`),
**committed-artifact**, **historical**. No **runtime-probed** evidence exists in
this report: this re-audit was static only - no tests, no full check chain and no
365-day season run were executed.

Re-audit baseline: the previous `findings-and-fixes.md` in this folder. Current
code was re-read independently; the prompt's "post-remediation" notes were
verified claim by claim rather than trusted.

## Status of the previous findings

| Id | Title | Status |
|---|---|---|
| H1 | Arming a campaign with a past start day charges and skips | **Still present** |
| M1 | Raw step severity persisted but never priced | **Partially resolved** |
| M2 | Compound readers take the first active event, not the maximum | **Still present** |
| M3 | Compound stamps frozen at event creation | **Still present** |
| M4 | No campaign armed by default | **Still present** |
| L1 | Steps without a matching incident playbook | **Still present** |
| L2 | Retainer price is flat | **Still present** |

## Resolved since previous audit

- **None fully resolved.**
- Partially resolved: **M1**. `src/farmbench/engine/events-breadth.ts#eventMagnitude`
  now accepts an optional `rawSeverity` and interpolates the published band
  (lines ~56-74), and `#summarizeEventBreadth` passes `event.rawSeverity`
  (lines ~167-192), so the `get_events` summary magnitude reflects the campaign
  step's 0..1 severity. The **loss** callers still never pass it
  (`events-breadth.ts#eventLossCents` lines ~128-149, called from
  `events.ts#createEventSystem` lines ~937-942 and
  `non-crop-insurance.ts` lines ~672-681), and hail intensity still reads only
  the label (`agronomy.ts` lines ~1769-1788).
- The prompt's claim "M2 replant pricing now has named seed/yield constants" is
  **not a resolution in this folder's numbering**: `REPLANT_SEED_UNITS` and
  `REPLANT_YIELD_FACTOR` are already cited in the previous stage-6 document,
  and this folder's M2 is the first-active compound read, which remains. The
  underlying stage-6 concern (fixed seed/replant pricing regardless of acres or
  crop) is still open (see N6).
- The prompt's claim "`activeHazardCount` de-duplicates campaign steps" is true
  for the engine function (`events.ts#activeHazardCount` lines ~1397-1426), but
  the observation field of the same name does **not** use it (see N4).

## Open findings

### High

#### H1 (carried). Arming a campaign with a past start day charges the retainer and silently skips elapsed steps

- Evidence: `src/farmbench/engine/events.ts#armDisasterCampaign` (lines ~687-735)
  validates only `1 <= startDay <= 365` (lines ~695-697) and posts
  `DISASTER_CAMPAIGN_ARMING_COST_CENTS` (250,000) before persisting the campaign.
  `#createEventSystem` fires a step only when `step.startDay === clock.day`
  (lines ~874-881), so elapsed steps never materialise. The tool's campaign path
  (`src/farmbench/tools/registry/events.ts#eventsToolEntries`, lines ~305-337)
  adds no past-day check, while its `eventId` path does reject
  `startDay <= state.clock.day` (lines ~266-273) - an inconsistent contract.
- Impact: cash is spent for hazards that can never fire; no warning is returned.
- Fix: in `armDisasterCampaign`, reject `startDay < state.clock.day` with a new
  `CAMPAIGN_START_IN_PAST` code (or clamp to today and reprice), mirror it in
  the tool mapping, and return the next unelapsed step in the arming result.

#### N1 (new). `createRun({ disasterCampaign })` throws `CAMPAIGN_ALREADY_ARMED` instead of arming

- Evidence: `src/farmbench/engine/run-config.ts#resolveRunConfig` puts the
  selection on the config as `activeDisasterCampaign` (lines ~282-284);
  `src/farmbench/engine/facade.ts#createRun` first applies that config
  (`applyRunConfigToState`, line ~196, which sets `runConfig: config`, see
  `run-config.ts#applyRunConfigToState` line ~466) and only then calls
  `armDisasterCampaign(state, campaignId, startDay)` (lines ~206-216).
  `#armDisasterCampaign` sees the identical persisted campaign and returns
  `{ ok: false, code: 'CAMPAIGN_ALREADY_ARMED' }` (lines ~698-701), so
  `createRun` throws `RangeError: cannot arm disaster campaign`.
- Impact: the documented run-config arming path (`lat.md/events-markets.md`
  line 35: "or a `disasterCampaign` run-config selection"; `lat.md/architecture.md`
  line 29: `createRun` "arms ... any disaster campaign") is dead; the
  `a3-seed-rates.test.ts` case that expects it to succeed (lines ~295-304)
  should fail as soon as tests run.
- Fix: strip `activeDisasterCampaign` from the config before
  `applyRunConfigToState` and arm once afterwards (or arm before applying), then
  keep the retainer posting single. Add a regression assertion that
  `createRun({ disasterCampaign })` returns `ok` state with cash reduced once.

### Medium

#### M1 (carried, partially resolved). Raw step severity reaches observation but not loss pricing

- Evidence: `events-breadth.ts#eventMagnitude` honours `rawSeverity`
  (lines ~56-74) and `#summarizeEventBreadth` passes it (lines ~173-177); but
  `#eventLossCents` still calls `eventMagnitude(input.eventId, input.severity)`
  with no raw severity (lines ~144-148), and both callers pass the coarse label
  (`events.ts` lines ~937-942; `non-crop-insurance.ts` lines ~672-681). Hail
  intensity also uses `activeEventSeverity`'s label
  (`agronomy.ts` lines ~1769-1788 with `HAIL_EVENT_INTENSITY`). The incident
  descriptor's severity is persisted (`emergency-response.ts#openIncident`
  lines ~387-393) but never read by the loss pass either.
- Impact: a 0.74 and a 0.75 step are identical to every priced channel; the
  persisted `rawSeverity` is only cosmetic in the summary read.
- Fix: thread `rawSeverity` through `eventLossCents` (add the optional field to
  its input) and pass it at both callers; use the magnitude instead of the
  label for hail regional intensity.

#### M2 (carried). Compound readers take the first active event, not the maximum

- Evidence: `events.ts#compoundLossFactor` (lines ~1428-1441) uses
  `state.events.find(...)?.compoundFactor`. The same first-match read is now
  duplicated in `emergency-response.ts#advanceIncidentsNight` (lines ~630-641)
  for incident losses, in `observe-views.ts#projectExternalities`
  (lines ~2144-2146) for the observation field, and in
  `crop-zones.ts#activeEventSeverity` (lines ~1693-1708) for hail/wind severity.
- Impact: an old single-hazard event stamped 1.0 shadows a later 1.5-1.75 stamp;
  every one of these channels understates the overlap, and a fix to
  `compoundLossFactor` alone would not fix incidents or observation.
- Fix: one shared derived read, e.g.
  `compoundFactorFor(state) = compoundEventFactor(activeHazardCount(state))`
  (or a `Math.max` reduce over active stamps), and make all four readers call it.

#### M3 (carried). Compound stamps are frozen at event creation

- Evidence: `events.ts#createEventSystem` assigns `compoundFactor` once to the
  newly triggered events (lines ~917-923); nothing refreshes existing stamps as
  later hazards start.
- Impact: an event created alone keeps 1.0 for its whole duration even if three
  hazards overlap it the next day.
- Fix: recompute at read time (see M2) so stamps become display-only, or map
  over active events and refresh on every creation.

#### M4 (carried). No campaign is armed by default

- Evidence: `activeDisasterCampaign` is optional and only set by the arm tool,
  `startDisasterCampaign`, or a run-config selection (`run-config.ts`
  lines ~282-284). `resolveRunConfig` never arms one. Mitigation found this
  pass: `compound-disaster-year` scenario ships in
  `scenario-library.ts` lines ~174-181, driven by
  `lifecycle-drivers.ts#environmentalEventDriverState` (lines ~839-864), and
  `get_disaster_campaign` lists campaign ids when nothing is armed.
- Impact: a default 365-day run never experiences the persona's scenario; the
  player must spend 2,500 cents to arm it (and the run-config path is broken,
  N1).
- Fix: keep the opt-in, but publish campaign descriptions (name, step count,
  span, kinds) in `availableCampaigns` instead of bare ids, and add a documented
  scenario preset arm.

#### N2 (new). Campaign schedules are not bounded to the 365-day season

- Evidence: `weather-compound-disasters.ts#compoundDisasterSchedule`
  (lines ~205-235) validates only the start day; `startDay + offsetDays +
  durationDays - 1` can reach 373 (e.g. `derecho_recovery` armed day 365:
  price-spike start 367, end 373). `events.ts` fires only on
  `step.startDay === clock.day` with `day` in 1..365, and
  `activeCompoundDisasters` throws for days outside 1..365
  (lines ~238-249). The arm tool's "stillRunning" guard compares
  `state.clock.day <= lastStep.endDay` without a year component
  (`tools/registry/events.ts` lines ~305-336).
- Impact: late-arm steps can never fire, the retainer buys less than the
  schedule implies, and a schedule ending past day 365 keeps the guard true in
  every later year (`day` resets each year), blocking a new arm indefinitely.
- Fix: reject or clamp schedules whose last `endDay > 365`, compare absolute
  day (`yearIndex * 365 + day`) in the guard, and report the clamped span in the
  arming result.

#### N3 (new). `get_disaster_campaign` reports schedule-derived stages as active and cannot preview an unarmed campaign

- Evidence: `tools/registry/events.ts#eventsToolEntries` (lines ~201-237)
  computes `active = activeCompoundDisasters(...)` from the *schedule*, not
  from persisted events, and returns it as `activeStages`; it also feeds those
  steps into `activeHazardCount`. `availableCampaigns` is
  `Object.keys(COMPOUND_DISASTER_CAMPAIGNS)`. The fallback schema declares
  `campaignId` and `activeStage`
  (`src/farmbench/tools/input-schema-fallbacks.json`), but the handler ignores
  both.
- Impact: after a past-start arm (H1) or a season-overflow arm (N2), the tool
  shows stages as active when no event exists, and an agent cannot inspect a
  campaign's steps before paying for it.
- Fix: take active stages from persisted events (`campaignId` match, tick
  window), add `nextStep`/`daysUntilNextStep`/`skippedSteps`, and accept
  `campaignId` to return a dry schedule preview.

#### N4 (new). Two different `activeHazardCount`/`compoundFactor` authorities disagree

- Evidence: `observe-views.ts#projectExternalities` (lines ~2130-2157) sets
  `activeHazardCount = currentActiveEvents.length + openIncidents` and
  `compoundFactor = first active event's stamp`, with an inclusive expiry test
  (`expiresAtTick >= ticks`) that differs from the engine's exclusive window
  (`isEventActive`). The engine (`events.ts#activeHazardCount` lines
  ~1397-1426) de-duplicates campaign steps and excludes incidents; the tool
  reports the engine number. The observation type is declared at
  `observe.ts` lines ~3230-3232.
- Impact: the same field name carries different numbers depending on the
  readout; an agent cannot tell which overlap count to trust, and the
  off-by-one at expiry flips a hazard's last tick.
- Fix: compute both observation fields from the engine helpers
  (`activeHazardCount(state)`, `compoundEventFactor(...)`) and use
  `tick < expiresAtTick`; keep the incident board separate.

#### N5 (new). High-severity hazards can never be amplified because the magnitude is capped before compounding

- Evidence: `events.ts#eventSeverityMagnitude` (lines ~434-453) maps
  `high` to 1 and then `Math.min(1, ... * compoundFactor)`, so any `high` event
  is pinned at 1 regardless of overlap. Campaign steps with `severity >= 0.75`
  are all labelled `high` (`events.ts` lines ~895-900). `compoundLossFactor`
  separately amplifies only the thermal-quality deficit
  (`agronomy.ts` lines ~1620 and ~2020-2032).
- Impact: the strongest hazards - the ones the campaign is built around - get
  zero amplification from the compound factor in structure/machine damage and
  in the market/outage severity reads; only medium/low events amplify.
- Fix: keep raw magnitude uncapped for amplification (cap at the consumer), or
  apply the compound factor to the final loss instead of the pre-capped
  severity; document which channels compound.

#### N6 (new). Replant playbook actions have no integrity gates

- Evidence: `emergency-response.ts#applyPlaybookAssetEffect` (lines ~191-256):
  `replant_field` finds the first failed field, resets it, and decrements
  **every** inventory lot whose id starts `seed-replant-` by
  `REPLANT_SEED_UNITS` (lines ~242-246); it never checks that a seed lot
  exists or matches the field's crop. `order_seed` defaults to `corn` when no
  stand is failed (lines ~198-200). `respondToIncident` (lines ~443-532)
  charges the once-keyed action before applying the effect, so
  `replant_field` with no failed stand costs 3,200 cents and changes nothing,
  and it can replant with no seed purchased. No final-planting/GDD gate is
  consulted (`REPLANT_TRIGGERS`/`replantFeasibleForDay` live in
  `timing-curves.ts` and are not imported here).
- Impact: an agent can pay for no-ops, get free replants, or burn several seed
  lots at once; the "time-bounded decision" is not actually bounded by agronomy.
- Fix: resolve one target field first and return a predicate code when none is
  failed; require and consume exactly the matching `seed-<crop>` lot for that
  field; carry field/crop through the incident descriptor; return
  `replantFeasibleForDay`/deadline in the action data.

#### N7 (new). The only scripted compound-disaster driver never responds to incidents or replants

- Evidence: `lifecycle-drivers.ts#environmentalEventDriverState` arms
  `hail_replant_squeeze` at day 90 (lines ~839-864) and the driver runs
  `runScriptedFarmYears` (lines ~988-1019); `runner/scripted.ts` has no
  incident/`respond_to_incident`/replant handling (grep: no matches for
  `incident`, `respond_to`, `replant`). `DRIVER_BANDS` for
  `compound_disaster_year` is a provisional 0.3-3 NAV ratio
  (lines ~405-409).
- Impact: the reference 365-day path measures passive damage only; the
  playbook, containment and replant-squeeze decision loop has no automated
  end-to-end coverage, so the "reward correct response" claim is unmeasured.
- Fix: add a bounded response routine to the driver (respond to the highest-loss
  open incident, replant only when `replantFeasibleForDay` says so) or split
  the band into passive-damage and responded arms.

### Low

#### L1 (carried). Campaign steps without an incident playbook

- Evidence: `INCIDENT_PLAYBOOKS` (emergency-response.ts lines ~40-155) has no
  `price_spike`, `fuel_shortage`, `drought` or `heat_wave` kinds; the auto-open
  mapping in `events.ts` (lines ~1102-1117) covers only flood/fire/hail/
  wind/derecho/replant/power. `fuel_shortage` has no engine consumer at all:
  grep finds it only in `events-breadth.ts#EVENT_MAGNITUDES` and the campaign
  table (`weather-compound-disasters.ts` line ~85), so that step is a notice.
- Fix: add market/outage playbooks or drop the kinds, and wire
  `fuel_shortage` into fuel pricing or a supply shock.

#### L2 (carried). Retainer price is flat

- Evidence: `events.ts#DISASTER_CAMPAIGN_ARMING_COST_CENTS` (line ~681) is one
  250,000-cent constant for every campaign regardless of steps or severity.
- Fix: derive it from step count and severity, or publish why it is flat.

#### N8 (new). Campaign persists across years and repeats every season

- Evidence: nothing clears `runConfig.activeDisasterCampaign`; step ids include
  `clock.yearIndex` (`events.ts` line ~883), and firing is day-only
  (line ~881), so a campaign armed in year 0 fires again on the same days in
  year 1+. The arm guard's day-only comparison (N2) is the only "finished"
  logic.
- Impact: a one-time paid scenario silently becomes an annual one, which may be
  intended but is undocumented and changes multi-year economics.
- Fix: stamp the campaign year, clear it at year end (or document recurrence
  and include the year in the guard).

#### N9 (new). Playbook labels promise effects the engine does not deliver

- Evidence: `get_replant_advice` ("Get replant economics") has no handler in
  `applyPlaybookAssetEffect` and returns no economics, even though the
  read-only observe tool of the same name does return feasibility
  (`tools/registry/observability.ts` lines ~2731-2813); hail `file_claim` does
  not create an insurance claim and `prepare_replant` prepares nothing
  (emergency-response.ts lines ~105-122, ~191-256). Their only settled effect is
  reducing the unmitigated-loss multiplier through `containment * 0.75`
  (lines ~687-690).
- Fix: either implement the promised payloads (economics from
  `replantFeasibleForDay`, a real insurance-claim record) or rename the actions
  to describe containment credit.

#### N10 (new). Stale/ignored schema surface around the campaign tools

- Evidence: `src/farmbench/tools/input-schema-fallbacks.json` carries an
  `active_disasters` entry but no tool of that name is registered anywhere in
  `src/` (grep: only the JSON). `get_disaster_campaign` declares
  `campaignId`/`activeStage` in the same file while its handler reads no
  arguments (registry/events.ts lines ~201-237).
- Fix: remove the stale entry and either honour `campaignId` (N3) or drop it
  from the declared keys.

## Checked and working

- Campaigns are catalogued with deterministic, sorted schedules
  (`weather-compound-disasters.ts` lines ~37-197, ~205-235).
- Steps materialise as deduped, bounded events with `campaignId` and
  `rawSeverity` (`events.ts` lines ~874-915).
- `compoundEventFactor` is correct and capped at 2 (`events.ts`
  lines ~1444-1450); the market price-spike read takes the maximum over active
  spikes (`market-system.ts` lines ~460-496).
- Campaign steps auto-open real incidents for flood/hail/wind/replant/power and
  feed structure/outage/damage systems (`events.ts` lines ~1102-1176).
- Incident actions are once-keyed, cash-checked, late-surcharged and reduce the
  unmitigated loss (`emergency-response.ts` lines ~443-572, ~622-734).
- `eventMagnitude` now interpolates a supplied band for observation summaries.
