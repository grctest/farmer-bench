# Findings and fixes — information-roi farmer

Severity: **Critical** = paid information cannot change a settled decision on the live path; **High** = a documented information capability is advisory-only, mispriced, or undiscoverable; **Medium** = partial/dead mechanics or dropped data that block ROI measurement; **Low** = schema/naming drift with a small agent impact. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and stored under `evidence/`.

---

## Critical

### F1 — Paid fidelity never reaches the decision: the spray treatment is computed from hidden truth

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#pestEpidemiologyAdvice:1393-1455` — line 1434 sets `pressure = 1 - input.quality`, where `quality` is hidden `fieldPestQuality(...)` built at `field-work.ts:496-513`. The noise-adjusted `observed` vector at `:573-583` is returned to the agent but never passed into the decision. `scoutingEntry.pressure` at `:603-610` is likewise `Math.max(components.weeds, components.insects, components.disease)` — hidden truth.

**Live-caller chain:** `field-work.ts#scout_field:441-671` (line 529) → `pestEpidemiologyAdvice` → `treatment` written into `field.scoutingHistory` at `:613-621` → `field-work.ts#sprayThresholdBlock:94-136` (line 108) → `spray_field` (`:175-189`). Sensor/subscription multipliers enter only the display block at `:543-559`; they do not reach line 529's inputs.

**`--seed 1` probe:** `probes/wide-scan.ts` ran 40 paired same-day runs (days 1–196 step 5) with and without `buy_sensor(rain_gauge)` + `subscribe(agronomy_service)`. `noiseMultiplier` 1.0 vs 0.468 on every paid sample; **0/40 flips** in `treat`, `currentPressure`, `netBenefitCentsPerAcre`, `advice`, or `historyTreatment`. Day 36: weeds 0.19 vs 0.20 but `currentPressure` 0.403931506849315 and `netBenefitCentsPerAcre` 8624 identical in both arms. Day 146: both arms flip together to `treat:false`, `economicThreshold:1`.

**Impact:** `lat.md/precision-agronomy.md` promises that scouting "converts paid information into better decisions"; on the live path the engine decides from hidden truth, so no fidelity purchase can change a work order through scouting.

**Fix:** Change `pestEpidemiologyAdvice`'s `pressure` input to the observed, noise-adjusted pressure (`observed.weeds/insects/disease`) and pass `observedQuality` only as a display field; write that decision to `scoutingEntry.treatment`. Add a regression test that a fixed seed/day with a purchased sensor changes both the observed pressure and the `spray_field` gate on a known threshold-crossing day.

---

### F2 — The paid `scout_field_visit` writes no `treatment`, so it can never gate a spray

**File/symbol:** `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:69-80` returns `{id, yearIndex, day, pressure, uncertainty, source}` only. `ScoutingObservationState` (`src/farmbench/engine/state/field-state.ts#ScoutingObservationState:322-332`) has no `treatment` field; the optional one is added by a module declaration in `field-work.ts:77-86` and populated only by the free `scout_field`.

**Live-caller chain:** `info-economy.ts#scout_field_visit:591-617` → `createScoutingRecord` (`scouting.ts:231-253`) → `scoutingObservation` (`scouting.ts:169-228`) → `toScoutingObservationState` → `field.scoutingHistory`. The gate `field-work.ts#sprayThresholdBlock:94-136` reads `entry.treatment.treat` and ignores paid entries. The free path `field-work.ts#scout_field:623-636` writes `treatment` and is the only gate-capable producer.

**`--seed 1` probe:** `probes/gate-contrast.ts`, day 146, `F-001`: paid visit alone → `historyKeys = [day,id,pressure,source,uncertainty,yearIndex]`, `historyTreatment:null`, `sprayCode:'INSUFFICIENT_INVENTORY'` (gate passed). Free scout alone → `historyTreatment:false`, `sprayCode:'BELOW_ACTION_THRESHOLD'`, `enablingTool:'scout_field'`. The paid visit's `pressure:0.346` (noisy) differs from the free scout's `0.439` (hidden), yet only the latter blocks the spray.

**Impact:** A $25 paid visit is strictly less decision-capable than the free `scout_field`; the agent pays for a number that is discarded at the work-order boundary.

**Fix:** Compute `treatment` inside `toScoutingObservationState` from `record.observation.values` using the same economics as `pestEpidemiologyAdvice`, add `treatment`, `focus`, `precision` and `errorBand` to `ScoutingObservationState`, and make `sprayThresholdBlock` fall back to `pressure`/`uncertainty` when `treatment` is absent.

---

## High

### F3 — Strip-trial estimates never reach a decision and never settle inside the scored year

**File/symbol:** `src/farmbench/engine/strip-trials.ts#stripTrialEstimate:148-209`, `#settleStripTrialRecord:223-253`, `#settleStripTrialsNight:260-305`; nightly caller `src/farmbench/engine/finance-system.ts:123`.

**Live-caller chain:** `stripTrialEstimate` ← `info-economy.ts#run_strip_trial:877`, `#get_trial_results:912`, `info-value.ts:105` (all reads/responses). `resultYieldPerAcre` ← `settleStripTrialsNight` → `state.stripTrials` → only `invariants-sensing-marketing-water.ts:220-240` and the type in `sensing-state.ts:58`. No planting/variety/input path reads either value.

**`--seed 1` probe:** `probes/ab-season.ts` paid arm: trial `TRIAL-0-1-1` at day 365 is `{status:'running', seasonsObserved:0, resultYieldPerAcre:null}`; setup estimate `{completedYears:0, confidence:'none'}`. `settleStripTrialRecord` requires `clock.yearIndex > startYearIndex + settled`, so even a 1-year result lands on day 1 of year 2 — outside the 365-day horizon.

**Impact:** `lat.md/precision-agronomy.md#Strip trials` describes a priced product-response estimate, but it is advisory-only and uncollectable within one benchmark season.

**Fix:** Settle a completed trial year at the crop-year close of its own year, and have `createPlantingWorkOrder` (`registry-work-order-planting.ts`) consult a completed same-field/crop trial to choose the higher-yielding variety, echoing the trial id into work-order data for attribution.

---

### F4 — Orientation exposes none of the information purchases, costs or owned state

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` (29 published keys, no info view) and `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:526` (37 levers, none of the four purchase tools), while `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127-165` already builds the missing view but has no caller in observation.

**Live-caller chain:** `buildObservation` ← `get_observation` (`registry/observe.ts:251`) ← dispatcher; `visibleProfitOpportunities` ← `get_profit_levers`. Neither imports the info-network snapshot.

**`--seed 1` probe:** `probes/discover.ts` / `ab-season.json`: `observationKeys` = 29 keys with no `sensors`, `subscriptions`, `scouting` or `stripTrials`; lever ids (37) include `soil_test` and `precision` but no `buy_sensor`/`subscribe`/`scout_field_visit`/`run_strip_trial`. After the paid bundle the status view is unchanged in shape.

**Impact:** An agent cannot discover the information economy, its prices, or its own portfolio from the status view; the A/B can only be run after reading tool source.

**Fix:** Add an `information` view to `buildObservation` reusing `informationNetworkSnapshot`, and four info levers to `visibleProfitOpportunities` with `tool`/`label`/`requires` naming cash and a field.

---

### F5 — Sensor NAV residual mislabels a rain gauge and creates an unearned paper gain

**File/symbol:** `src/farmbench/engine/scoring.ts#SENSOR_RESIDUAL_CENTS:113-121` (soil_moisture 45,000¢) and `#sensorCapitalCents:141-148`; `src/farmbench/tools/registry/info-records.ts#toSensorState:27-49` maps `sensorId:'rain_gauge'` → `kind:'soil_moisture'`. The rain gauge actually costs 18,000¢ (`info-sensors.ts#SENSOR_CATALOG:34-46`).

**Live-caller chain:** `buy_sensor` (`info-economy.ts:324-349`) → `toSensorState` → `state.sensors[].kind` → `sensorCapitalCents` → `computeNav().sensors` → `scoreFarmRun` / `navSnapshot`. Forced-liquidation haircut for `sensors` is 0.5 (`scoring.ts:345-357`), still leaving 22,500¢ > cost.

**`--seed 1` probe:** `probes/nav-sensor.ts`: one rain gauge → cash 10,000,000 → 9,982,000¢, `sensors` NAV bucket 0 → 45,000¢, total NAV 26,586,000 → 26,613,000¢ (**+27,000¢**).

**Impact:** Buying information raises NAV without changing any decision — the exact opposite of the ROI lens — and can mask the real cost of an unproductive information purchase in scoring.

**Fix:** Derive residual from the actual `SENSOR_CATALOG.costCents` times remaining-life fraction and a haircut; fix `toSensorState` so `rain_gauge` keeps a distinct `kind` (add one to `SensorState['kind']` if needed) rather than borrowing `soil_moisture`'s residual.

---

## Medium

### F6 — No realized-ROI accounting anywhere on the public surface

**File/symbol:** `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries:73-114` returns only portfolio lists; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127-165` likewise has no spend/benefit fields. No `infoAttribution` seam exists in `src/farmbench/engine/state/`.

**Live-caller chain:** `get_value_of_information` ← dispatcher → read-only payload; no settlement consumer. The full A/B probe had to sum debits from dispatcher traces manually.

**`--seed 1` probe:** `ab-season.json#paid.purchases.valueBefore/valueAfter` — before all arrays empty; after, arrays list owned items but no `spendCents`, `decisionsChanged` or `realizedRoiCents`. Full-season Δcash −71,379¢, ΔNAV −26,847¢ are computed externally, not reported by the game.

**Impact:** Even a future decision-chain fix would leave the agent unable to tell whether information paid off.

**Fix:** Add an `infoAttribution` seam keyed by sensor/subscription/scout/trial id (`spendCents`, `decisionsInfluenced[]`, `settledDeltaCents`) and project `spendCents`/`realizedRoiCents` through `get_value_of_information` and `informationNetworkSnapshot`.

---

### F7 — The field scouting seam drops the precision the agent paid for

**File/symbol:** `src/farmbench/tools/registry/info-records.ts#scoutingPressure:52-66` and `#toScoutingObservationState:69-80`; `src/farmbench/engine/state/field-state.ts#ScoutingObservationState:322-332` stores a single `pressure`, `uncertainty = noiseMultiplier*0.25`, and `source`.

**Live-caller chain:** `scout_field_visit` → `toScoutingObservationState` → `field.scoutingHistory`; the only downstream reader of that array is `hasRecentScouting` (`application-constraints.ts:1186-1199`, year/day only) and `sprayThresholdBlock` (`treatment` only). `precision`, `errorBand` and `focus` have no reader.

**`--seed 1` probe:** `ab-season.json#paid.purchases.scoutVisit.observation` has `precision:0.743` and `errorBand {weeds:0.048, insects:0.036, disease:0.03}`; the persisted field entry is `{pressure:0.087, uncertainty:0.117, source:'sensor'}` — the error bands are gone.

**Impact:** Fidelity is visible in the tool response but not in the state that decisions read, so no downstream mechanic can use it.

**Fix:** Carry `focus`, `precision`, `errorBand` into `ScoutingObservationState` and use `uncertainty` (not a constant `noiseMultiplier*0.25`) in the gate.

---

### F8 — `stripTrialEstimate` recomputes what settlement already stored

**File/symbol:** `src/farmbench/engine/strip-trials.ts#stripTrialEstimate:153-158` loops `trialYearResult` on every call; `#settleStripTrialRecord:228-252` stores the same results in `settledResults`/`settledAnnualMeanDifference`; `#settleStripTrialsNight:268-296` mirrors them to `state.stripTrials`.

**Live-caller chain:** `get_trial_results`/`get_value_of_information`/`run_strip_trial` → `stripTrialEstimate` (recompute) while the night pass writes a separate copy — two sources of truth for the same estimate.

**`--seed 1` probe:** setup `estimate.confidence:'none'`; at day 365 `state.stripTrials[0].resultYieldPerAcre:null`. Because no year settles inside the horizon, the duplication is currently invisible, but the two paths would disagree once F3 is fixed.

**Impact:** Fixing in-season trial settlement without deduplicating would make the read-time estimate and the settled result diverge.

**Fix:** In `stripTrialEstimate`, prefer `trial.settledResults` and `trial.settledAnnualMeanDifference` when present; call `trialYearResult` only for un-settled years. Add a test asserting read-time and settled estimates are equal after `settleStripTrialsNight`.

---

## Low

### F9 — Numeric snake_case tool arguments are silently dropped

**File/symbol:** `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:206-251` maps only string ids (`field_id`, `crop_id`, …); `#normalizeToolArgKeys:253-264` copies only string-valued snake keys. `info-economy.ts#run_strip_trial:750-795` reads `durationYears`/`years`, `stripAcres`/`strip_acres` and `replicates`/`reps`.

**Live-caller chain:** dispatcher `invokeTool` → `normalizeToolArgKeys` → `validateToolArgs` → `run_strip_trial` handler.

**`--seed 1` probe:** `ab-season.json#paid.purchases.trial` — call sent `duration_years:1`, `variety_a:'corn-95rm'`, `variety_b:'corn-115rm'`; recorded trial has `durationYears:2` (default) and catalog-selected varieties. The agent is charged 8,200¢ for a different trial than requested.

**Impact:** An agent using the common snake_case convention gets a silently different, longer information purchase — compounding F3.

**Fix:** Generalize `normalizeToolArgKeys` to copy any non-`undefined` snake_case value (including numbers) to its camelCase alias, add `duration_years→durationYears` and `strip_acres→stripAcres` to `TOOL_ARG_ALIASES`, and reject unknown numeric snake keys instead of dropping them.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Spray treatment uses hidden `fieldPestQuality`; 0/40 seed-1 days flip despite 1.0 → 0.468 noise |
| F2 | Critical | Paid `scout_field_visit` writes no `treatment`; free `scout_field` alone gates spray |
| F3 | High | Strip-trial result has no decision consumer and settles after the 365-day horizon |
| F4 | High | No info tools, costs or owned info state in observation or profit levers |
| F5 | High | Rain gauge mislabelled `soil_moisture`: −18,000¢ cash, +27,000¢ NAV |
| F6 | Medium | No spend/benefit/decision attribution; realized ROI cannot be reported |
| F7 | Medium | Field scouting seam discards focus, precision and error bands |
| F8 | Medium | `stripTrialEstimate` duplicates night-settled results |
| F9 | Low | Numeric snake_case args (`duration_years`) silently defaulted |
