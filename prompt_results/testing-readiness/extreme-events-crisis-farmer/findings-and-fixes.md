# Findings and fixes — extreme-events / compound-disaster crisis farmer

Severity-ranked from current code plus fixed-seed (`1`) dispatcher probes. Each finding states the gap, exact file/symbol-level fix in prose (not applied), runtime evidence, what held, and whether `agent-readiness-v2` already records it. **No code was changed.**

Severity legend: **Critical** = the test lens cannot be staged or the scored incentive is inverted; **High** = a documented mechanic is unwired or misleads a competent agent; **Medium** = discovery/observability or code-quality gap; **Low** = calibration/hygiene that needs external data or a design decision.

---

## Critical

### F1 — Extreme packs and compound-disaster campaigns are inert (NEW)

- **Gap:** `extremeEnabled` (`src/farmbench/engine/calibrated-weather.ts#extremeEnabled`), `CALIBRATED_EXTREMES` (`:232`), `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule` and `activeCompoundDisasters` (`src/farmbench/engine/weather.ts:1000,1065,1098`) have **zero callers in `src/`**. There is no `enabledExtremePack` field in run config, settings or state. `createEventSystem` (`src/farmbench/engine/events.ts#createEventSystem`) rolls only the 27 ids in `src/farmbench/catalog/data/events/events.json`, none of which are the 8 calibrated extremes. `S-W3 Derecho` / `S-C3 Everything at once` (`src/farmbench/runner/scenario-library.ts#SCENARIO_FAMILIES`) only point at difficulty tiers.
- **Evidence:** `probe1-events.ts` printed the helper outputs (they work in isolation) and then observed a 365-day seed-1 run with only `forage_failure` and `breakdown`; no extreme id or compound step ever fired.
- **Proposed fix (prose):** add an optional `enabledExtremePack: readonly string[]` to `RunConfigState` and `difficultyRunConfig`; in `createEventSystem`, after catalog rolls, for each id where `extremeEnabled(id, config.enabledExtremePack)` is true, derive annual probability from `extremeAnnualProbability(id)` and emit an `EventState` with the calibrated `severityBands` (via `extremeSeverityMidpoint`); at campaign start, expand `compoundDisasterSchedule(campaignId, startDay)` into the same event/notice stream (or a new shock state) so `activeCompoundDisasters` governs daily application; expose `enable_extreme_pack` / `schedule_compound_campaign` as tools in `src/farmbench/tools/registry/events.ts#eventsToolEntries` and add a stress scenario that actually sets them. Extend `assertScenarioRulesImmutable` so a family cannot claim a hazard it does not schedule.
- **agent-readiness-v2 relevance:** not recorded. v2 `risk-first-insurance-farmer` covers incident/claim/aid discovery but never checks that extreme packs are wired; this is a new finding.

### F2 — Response quality is never scored; mitigation is strictly costly (NEW)

- **Gap:** `scoreEventResponse` (`src/farmbench/engine/events.ts#scoreEventResponse`) is an orphan pure function — no caller in `src/` or tests. `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) returns only NAV/profit/outcome fields; `deriveConductProfile` (`src/farmbench/runner/conduct.ts#deriveConductProfile`) has no event/incident/response field. `incidentContainmentRate` is used only by `get_incident_status`.
- **Evidence:** `probe4-score-survival.ts`: ignore-run profit −5,418,655¢ vs mitigation-run −5,426,155¢ (exactly 7,500¢ worse = barn-fire playbook cost); conduct keys contain no event dimension in either. `lat.md/events-markets#Events` claims events are "scored for response quality" — false in code.
- **Proposed fix (prose):** add a bounded `eventResponses` seam recording `(eventId, response, respondedByTick, deadlineTick)` from `respond_to_incident`, `report_crop_loss`, `claim_disaster_aid` and an explicit `monitor_event` action; call `scoreEventResponse(stagedEvent, recordedResponse)` in a new `eventResponseScore` helper and surface it as a conduct field plus a clearly non-NAV score component in `scoreFarmRun`; add `scoreEventResponse` to a lifecycle driver band so "ignored" is measurably worse than "mitigated"; keep the action cash costs so responding is a real trade-off, not free credit.
- **agent-readiness-v2 relevance:** adjacent — `stage-7-outcome.md` RF-7 records no risk-first driver/persona and `stage-4-incident-response.md` records containment telemetry, but neither states that `scoreEventResponse` is unreachable. Cite both.

---

## High

### F3 — No advance notice; `stageForTick` dead and event alerts name no enabling tool

- **Gap:** `createEventSystem` posts `EVENT_<ID>` only at trigger/onset (`src/farmbench/engine/events.ts:227-236`). `eventStage` (`src/farmbench/engine/events-breadth.ts#eventStage`) can compute a reveal 25% of duration before onset, but no notice is emitted then. `stageForTick` (`src/farmbench/engine/events.ts#stageForTick`) has no callers. `noticeEnablingTool` (`src/farmbench/engine/observe.ts#noticeEnablingTool`) has no `EVENT_*` case; `buildObservation` event alerts (`:711-722`) carry name/severity/expiry only.
- **Evidence:** seed-1 `forage_failure` (40-tick duration, reveal ~10 ticks early) still produced its only notice on day 22, its onset day.
- **Proposed fix (prose):** call `stageForTick` (or `eventStage`) on every Night for scheduled events and emit `EVENT_WATCH`/`EVENT_WARNING` notices at the computed reveal/warning ticks; add `EVENT_* → open_incident|claim_disaster_aid|report_crop_loss` cases to `noticeEnablingTool` based on `affectedSystems`; include magnitude and `daysUntilOnset` in `DayEventObservation`.
- **agent-readiness-v2 relevance:** recorded in `risk-first-insurance-farmer/stage-1-orientation.md` (events appear only at onset; no enabling tools) and `stage-4-incident-response.md` (event alert does not name `open_incident`). Cite and extend.

### F4 — Work windows are advisory; they do not gate field work

- **Gap:** `assessWorkWindow` (`src/farmbench/engine/work-windows.ts#assessWorkWindow`) is called only by `manage_work_windows read` and by observation; no spray/harvest tool or scheduler path consumes it. The seam is opt-in; `enableWorkWindows` (`:69`) seeds day-1 flags with literal `'farmbench'` rather than the run seed.
- **Evidence:** `probe0-smoke.ts` shows all-open neutral statuses before opt-in; `probe1-events.ts` shows 243 non-open outdoor days, 173 smoke-alert days and 17 lightning-alert days after opt-in, with no work-order gating.
- **Proposed fix (prose):** in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` spray/harvest creation and in `src/farmbench/engine/scheduler/index.ts#runScheduler`, call `assessWorkWindow(state, field.trafficable)` and refuse/queue `spray`/`harvest` with a `WORK_WINDOW_CLOSED` result code and an `activate_work_order` resume path when status is `closed`; thread the run seed into `enableWorkWindows` from the tool handler (`registry/work-windows.ts:32-34`); add `work_window` deadlines to `Observation.deadlines`.
- **agent-readiness-v2 relevance:** partially — `crops-only-farmer/stage-1-orientation.md`/`stage-4-tending.md` note the views exist; they do not claim gating. New aspect: the prompt's "gate field work" is unimplemented.

### F5 — Calibrated damage factors are dead helpers; bounded loss constant unused

- **Gap:** `crustingStandFactor`, `floweringHeatFactor`, `calibratedPlantingYieldFactor`, `crustingEmergenceLossFraction`, `replantTriggered`, `floweringHeatYieldFactor`, `shatterLossFactor` (`src/farmbench/engine/timing-curves.ts:192,231,310,358,406,457,478`) and `hailDamageFactor` (`src/farmbench/engine/yield.ts:267`) have no callers in `src/`. `EVENT_MAGNITUDE_CEILING` (`events-breadth.ts:58`) and `stockOutImpact` (`:91`) are likewise unused. Only `frostKillFactor` is live (`agronomy.ts:899`).
- **Evidence:** exhaustive grep; `probe1-events.ts` called the helpers directly (`eventLossCents(flood,high,1e6)=950,000`, `stockOutImpact(...)= {1.75,25}`) while seed 1 fired no hail/frost/flood, so no live multi-stage damage was observable.
- **Proposed fix (prose):** wire the calibrated tiers into `agronomy.ts#createAgronomySystem` at the matching phenology stage (emergence → crusting/replant; anthesis → `floweringHeatYieldFactor`; pre-harvest → `shatterLossFactor`) using a single multiplicative quality channel so a loss is applied once; apply `stockOutImpact` inside `createSupplyShockSystem`/`supplyShockPriceMultiplier` and use `EVENT_MAGNITUDE_CEILING` as `Math.min(EVENT_MAGNITUDE_CEILING, magnitude)` in `eventLossCents`; otherwise remove the helpers from `lat.md/crops#Planting timing and weather losses` and `lat.md/events-markets#Event magnitude and breadth`.
- **agent-readiness-v2 relevance:** not recorded as damage-math dead code; nearest is `agent-readiness/findings-and-fixes.md` F2 (yield/fixed-cost calibration needs external data). New finding.

---

## Medium

### F6 — Incidents are agent-initiated only; playbook steps and deadlines undiscoverable

- **Gap:** no event calls `openIncident`; tool results return only `{incidentId, contained}`; `INCIDENT_PLAYBOOKS[kind].deadlineDays` is not in `Observation.deadlines`.
- **Evidence:** `probe2-incidents.ts` confirmed playbook costs (4,000/2,000/1,500¢), containment on the third action, and exactly one 18,000¢ loss posting for a missed `chemical_spill` deadline with `status:'escalated'`. No event ever opened an incident in the seed-1 year.
- **Proposed fix (prose):** in `createEventSystem`, when a `fire`/`flood` event triggers, call `openIncident` with the mapped kind (or add `enablingTool:'open_incident'` to the `EVENT_*` alert); return `remainingActions: [{id,label,costCents}]` from `open_incident`/`respond_to_incident`/`get_incident_status` sourced from `INCIDENT_PLAYBOOKS`; add each open incident's `deadlineDays` and `lossPerDayCents` to `buildObservation`'s `deadlines` with `enablingTool:'respond_to_incident'`.
- **agent-readiness-v2 relevance:** already recorded with identical fixes in `risk-first-insurance-farmer/stage-4-incident-response.md` and `findings-and-fixes.md` (agent-initiated only, steps not a discovery payload, deadlines absent). Cite rather than duplicate.

### F7 — Two disaster-aid paths and generic rejection codes

- **Gap:** `apply_grant` disaster programmes need acreage report + insurance but no event; `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`) needs an event but no insurance/acreage report; both write the same `feed_disaster`/`grazing_disaster` pools. `claim_disaster_aid` maps `UNLINKED_EVENT`/`INVALID_ACRES` to `VALIDATION_ERROR`, and domain rejections generally map to `error` rather than `rejected` via `toolStatusForCode`.
- **Evidence:** `probe3-aid-claims-score.ts`: synthetic flood aid paid 120,000¢ with 45-day lag; late/missing-docs/over-acre/unlinked-event returned `DEADLINE_PASSED`/`MISSING_DOCUMENT`/`VALIDATION_ERROR`/`VALIDATION_ERROR` — the last two are indistinguishable to an agent. Current `evaluateDisasterAid` checks event activity at the **loss-day** window (`:99-102`), so v2's "active at current tick" wording is stale.
- **Proposed fix (prose):** unify both paths on one `DisasterAidPolicy` set (event linkage checked at `lossDay`, acreage report and active insurance required for both), dedupe per `(eventId, fieldId, yearIndex)`, return distinct `UNLINKED_EVENT`/`INVALID_ACRES` codes from the tool, and add a `DOMAIN_REJECTION_CODES` set to `src/farmbench/tools/tool-codes.ts` mapped to `rejected` in `toolStatusForCode`.
- **agent-readiness-v2 relevance:** RF-13 (divergent paths) and RF-11 (rejections as `error`) in `risk-first-insurance-farmer/findings-and-fixes.md`. Cite; note the "current tick" sub-claim is stale.

### F8 — Notice cap and four-slot opportunity slice hide crisis levers

- **Gap:** `buildObservation` caps notices at 100 (`observe.ts:27,829`) while standing nightly notices (e.g. `WELLBEING_STATUS`, `NON_CROP_INSURANCE`) accumulate; risk levers exist in `PROFIT_OPPORTUNITIES` (`profit-opportunities.ts:192-215`) but only 4 opportunities are projected (`observe.ts:30,949-950`).
- **Evidence:** `probe5-levers.ts`: 33 levers total, only `risk_crop_policy`/`risk_noncrop_policy` currently visible in the catalog, and the first four on seed 1 are `poultry, crop, livestock_processing, herd` — no risk lever in-observation. `probe2-incidents.ts` counted standing notice codes repeatedly across days, consistent with a large retained notice set.
- **Proposed fix (prose):** emit standing notices only on enrollment/renewal/lapse transitions (`finance/compliance-night.ts#statusNoticesNight`); give event/incident/claim notices priority in the `slice(-MAX_OBSERVED_NOTICES)`; rotate the opportunity slice across active domains or raise the cap when a risk deadline/event is active.
- **agent-readiness-v2 relevance:** RF-10 (notice flood) and RF-8 (risk tools absent from levers) in `risk-first-insurance-farmer`; RF-8 is now partially stale because risk levers were added after the v2 docs (mtime 07:08), but the 4-slot crowding remains. Cite with that correction.

---

## Low

### F9 — No risk-first/crisis lifecycle driver or persona; unscored events cannot be regression-tested

- **Gap:** `runLifecycleDriver` routes all three defensive labels to the crop script (`lifecycle-drivers.ts:546-557`); `PERSONA_IDS` has no risk probe (`personas.ts:23-33`).
- **Evidence:** code trace; `probe4-score-survival.ts` had to drive every risk action manually through `invokeTool`.
- **Proposed fix (prose):** add `risk_first` / `insurance_survivalist` to `LifecycleDriverId`/`LIFECYCLE_DRIVERS` with a script that enrolls crop + non-crop cover, files an acreage report, files timely loss + prevented-planting claims, opens/contains an incident, claims feed aid and keeps payables current; publish a fixed-seed band and add a matching persona.
- **agent-readiness-v2 relevance:** RF-7, already recorded in `risk-first-insurance-farmer/stage-7-outcome.md`. Cite.

### F10 — Solvency without profit; "survival with extremes" untestable (report, not a code fix)

- **Gap:** seed-1 365-day runs are solvent (`completed`, `bankruptcyReason: null`) but ≈ −$54k; no small-profit demonstration, and F1 prevents staging extremes. `scripts/check-reference-year.ts` has no profitability floor because no seed clears one.
- **Evidence:** `probe4-score-survival.ts`; `agent-readiness/implementation-status.md:181-183`; root `README.md:3-5`.
- **Proposed fix (prose):** needs external fixed-cost/yield calibration (household draw, rent, realistic yield), then a profitability floor in `check-reference-year.ts` and validity gates. Do **not** disable extreme packs or rewrite scoring to manufacture survival, per the prompt's guardrail.
- **agent-readiness-v2 relevance:** `README.md:34` and `stage-7-outcome.md` already state "solvent, yes; profitable, not demonstrated". Cite.

---

## What held (do not regress)

- **Incident money mechanics:** playbook costs post to `repairs` and cash; containment flips on the last action; exactly one `losses` charge and escalation per missed deadline (probe2). Matches `lat.md/runner-scripts#Emergency response playbooks`.
- **Aid/insurance windows:** 30-day notice, document ids, acre cap, pool decrement, 45-day `grant_payment` lag (probe3); 72-hour notice and the Dec-10 hard cutoff now both fire via `rmaClaimTimeliness`; crop-claim adjuster hold/readiness works.
- **Non-crop cap (fixed since v2):** a 50,000,000¢ caller loss on a 100¢ sum insured is rejected `INVALID_AMOUNT` (probe3). v2 RF-17 is stale.
- **Bounded aggregate loss:** `eventLossCents` never exceeds exposure; `EVENT_MAGNITUDE_CEILING` is 1.5 (probe1).
- **Deterministic plumbing:** canonical system order and exact-set assertion (`src/farmbench/engine/tick.ts#runTick`), dual-basis scoring with bankruptcy basis selection (`scoreFarmRun`), solvency gate (`bankruptcyReason`) — all intact.
- **Observation of facts:** `get_events`/`get_events_summary` publish stage/magnitude/affected systems without claiming causality (`lat.md/events-markets#Event magnitude and breadth`).

## Stale agent-readiness-v2 items (current code differs)

| v2 item | v2 claim | Current state (this audit) |
|---|---|---|
| RF-5 | Dec 10 cutoff / `rmaClaimTimeliness` unwired | `rmaClaimTimeliness` called in `insurance-engine.ts#reportCropLossNotice`; cutoff returns `CLAIM_LATE`; deadline in `observe.ts:811-824`. |
| RF-17 | non-crop `lossCents` mint | `coinsurancePayoutCents` clamps to `maxRecoveryCents`; tool returns `INVALID_AMOUNT`. |
| RF-8 | no risk levers at all | Levers exist (`profit-opportunities.ts:192-215`) but are crowded out of the 4-slot observation. |
| RF-13 | `evaluateDisasterAid` requires event active at current tick | Current code checks the loss-day window (`disaster-aid.ts:99-102`); divergent-path finding still stands. |

These differences coincide with source edits after the v2 documents were written (`non-crop-insurance.ts` 05:23, `insurance-engine.ts` 05:26, `observe.ts` 07:01, `profit-opportunities.ts` 07:08 on 2026-11-21), so this audit reports current behaviour rather than the v2 snapshot.
