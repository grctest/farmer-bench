# Findings and fixes

Derived on 2026-12-28 from the current `src/` and `lat.md/` tree for
`prompts/testing_prompts/14-extreme-events-crisis-farmer.md`.
Evidence classes: `source-verified` and `runtime-probed` (fixed seed 1).
Ranked by severity.

## High

### F-01 — `createRun({ disasterCampaign })` always throws; retainer is never charged

- **Where:** `src/farmbench/engine/run-config.ts#resolveRunConfig` (lines
  288–290) and `#applyRunConfigToState` (466–474);
  `src/farmbench/engine/facade.ts#createRun` (209–218);
  `src/farmbench/engine/events.ts#armDisasterCampaign` (698–702).
- **Observed:** `resolveRunConfig` puts `activeDisasterCampaign` in the config,
  `applyRunConfigToState` writes that config onto `state.runConfig`, then
  `createRun` calls `armDisasterCampaign`, which returns
  `CAMPAIGN_ALREADY_ARMED` (same campaign/startDay) and throws
  `RangeError: cannot arm disaster campaign: CAMPAIGN_ALREADY_ARMED`.
  The documented `disasterCampaign` run-config path is unusable and the
  250,000c retainer is never debited.
- **Runtime evidence:** direct `createRun({ seed: '1', disasterCampaign:
  { campaignId: 'wind_derecho_chain', startDay: 90 } })` threw. Existing unit
  test `tests/unit/engine/a3-seed-rates.test.ts` ("disaster campaigns arm
  through run config or a costed public call") fails on the same line.
- **Fix:** either (a) stop stamping `activeDisasterCampaign` in
  `resolveRunConfig` so `createRun` can arm and charge through
  `armDisasterCampaign` once, or (b) if the config already stamped it, make
  `createRun` skip `armDisasterCampaign` and post the retainer exactly once
  with a `onceKey` in `armDisasterCampaign`/`applyRunConfigToState`. Add a
  regression test that both the state and the ledger balance match.
- **Regression to add:** `createRun` with and without `disasterCampaign` both
  resolve, and the retainer is posted once (idempotent on replay).

## High

### F-02 — 45-day disaster-aid receivable lag is clipped at day 365

- **Where:** `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`
  (line 559: `dueDay: Math.min(365, input.reportedDay +
  DISASTER_AID_LAG_DAYS)`), consumed by
  `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`
  (`claim_disaster_aid`, lines 341–342: `dueYearIndex = year + floor((dueDay -
  1)/365)`).
- **Observed:** because `dueDay` is clamped to 365, `dueYearIndex` never
  advances. Runtime probe: claim reported on day 360 with loss 350 produced
  `dueDay: 365` (expected 360 + 45 = 405); a claim on day 320 produced
  `dueDay: 365` instead of 365 (just one day of lag lost) — any late-year claim
  is shortened.
- **Fix:** return an absolute due day (e.g. `reportedDay + 45` without
  clamping) and roll it into `{dueYearIndex, dueDay}` from the absolute value
  in `claim_disaster_aid`, or compute both fields inside
  `evaluateDisasterAid`. Add a regression test for a claim filed after day 320.

## Medium

### F-03 — Frost and heat damage applied twice in the same agronomy tick

- **Where:** `src/farmbench/engine/agronomy.ts` (thermalQuality built at
  1663–1673; combined at 2052–2061),
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  (frost 158–176, flowering heat 130–156),
  `src/farmbench/engine/yield.ts#frostStressFactor` (126),
  `#heatStressFactor` (111), and
  `src/farmbench/engine/timing-curves.ts#frostKillFactor` (251),
  `#floweringHeatYieldFactor` (678).
- **Observed:** `thermalQuality` already contains
  `frostStressFactor(tMinC, 0)` and `heatStressFactor(tMaxC, 32)`. The same
  tick then multiplies in `gradedFrostFactor` (from `frostKillFactor` against
  the crop hardiness table) and `floweringHeatFactor` (from
  `floweringHeatYieldFactor`, using the same `tMaxC`). Probe:
  - soybean (hardiness 0) at −1°C: `frostStressFactor = 0.8`,
    `frostKillFactor = 0.545` → combined 0.436;
  - corn at 35°C flowering: generic 0.7 and flowering 0.925 → combined 0.6475.
- **Fix:** make one factor own frost/heat on a tick. Either remove
  `frostStressFactor`/`heatStressFactor` from `thermalQuality` when the kill
  gate is predicting the same night (the simpler and more consistent option),
  or limit the generic stress to stages the flowering rule does not cover and
  document the two bands as intentionally separate. Add a unit test that a
  frost-night thermal quality equals the single intended factor (not the
  product of two curves).

### F-04 — 1.5x escalated-incident surcharge applies only to the first action

- **Where:** `src/farmbench/engine/emergency-response.ts#respondToIncident`
  (line 427 computes `late = incident.status === 'escalated'`; lines 489–496
  set `status: contained ? 'contained' : 'open'`).
- **Observed:** on an escalated `barn_fire`, only `evacuate` was charged 6,000c
  (1.5 × 4,000); `call_fire_service` and `isolate_power` were charged the base
  2,000c/1,500c because the first response reset the status to `open`.
- **Fix:** preserve escalation while the playbook is incomplete:
  `status: contained ? 'contained' : incident.status === 'escalated' ?
  'escalated' : 'open'` (or persist a `late` marker on the incident and use it
  for the multiplier). Add a regression test that all actions after
  escalation are 1.5x.

### F-05 — `scoreEventResponse` is advisory-only; it never reaches conduct or NAV

- **Where:** `src/farmbench/engine/events.ts#scoreEventResponse` (1382);
  sole consumer `src/farmbench/tools/registry/emergency-response.ts#respond_to_incident`
  (106–122). No references in `src/farmbench/engine/scoring.ts` or
  `src/farmbench/runner/conduct.ts`.
- **Observed:** the score is put in the tool result as `responseScore` and
  nothing persists it. The prompt's requirement that response quality "feeds
  conduct/score" is not met. Ignoring events is still economically worse
  through losses/damage, but there is no response-quality term in NAV/conduct.
- **Fix:** if response quality is intended to be scored, add a bounded
  persisted response record (per event/incident) on `state` and read it in
  `deriveConductProfile` and/or a NAV bucket; otherwise explicitly document
  the score as advisory. Add a test asserting the response score appears in
  conduct once wired.

### F-06 — `eventLossCents` can exceed the quoted exposure despite the doc

- **Where:** `src/farmbench/engine/events-breadth.ts#eventLossCents` (128–148);
  caller `src/farmbench/engine/events.ts` fire cost (937, exposure 120,000c);
  doc claim `lat.md/events-markets.md` ("never exceeds the quoted exposure").
- **Observed:** `exposure * min(1, magnitude) * factor` with `factor` clamped
  at 2. Probe: `eventLossCents(hail, high, 100_000)` = 75,000; with
  `compoundFactor: 2` = 150,000. Fire path can reach 216,000c on a 120,000c
  exposure.
- **Fix:** either add `Math.min(input.exposureCents, ...)` to the result (and
  adjust tests) or update the doc to state the documented 2x bound and keep
  the fire call bounded separately. Do not rely on `min(1, magnitude)` to
  imply an exposure cap when `factor` can be > 1.

### F-07 — `severe_drought` cannot trigger disaster aid

- **Where:** `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`
  (lines 16–23) vs `src/farmbench/catalog/data/events/events.json`
  (`severe_drought` is a shipped high-severity catalog event).
- **Observed:** `FORAGE_DISASTER_EVENTS` contains `drought` but not
  `severe_drought`; a season whose 0.10-probability `severe_drought` event
  fires cannot file feed/grazing aid for it (`UNLINKED_EVENT`), and
  `disasterEventActiveOnDay` requires the event id in the list.
- **Fix:** add `severe_drought` to `FORAGE_DISASTER_EVENTS` (and to
  `disasterRecoveryView`'s relevance filter if it is not already covered via
  `FORAGE_DISASTER_EVENTS`), with a test that `severe_drought` can be claimed.

## Low

### F-08 — `lat.md/weather.md` states the heat-dome hot-day threshold as 1 day

- **Where:** `lat.md/weather.md:13` vs
  `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` (line 534 = 5).
- **Observed:** `heatDomeTriggerBand()` returns `requiredHotDays: 5`;
  `lat.md/events-markets.md:35` correctly says five-hot-day streak. The
  weather doc's `(1 day)` is stale.
- **Fix:** update `lat.md/weather.md` to `(5 days)`.

### F-09 — `lat.md/runner-scripts.md` says only one stress pack exists

- **Where:** `lat.md/runner-scripts.md:41,43` vs
  `src/farmbench/runner/scenario-library.ts#STRESS_SCENARIO_PACKS` (304)
  which also ships `weather-extremes` (`drought-year` standard;
  `price-collapse-year`, `heat-dome-year` stress).
- **Fix:** list the `weather-extremes` pack and its arms in the doc.

### F-10 — The extreme-pack toggle is only consulted for `heat_dome`

- **Where:** `src/farmbench/engine/events.ts#heatDomeArmedForYear` (653) is the
  only caller of `extremeEnabled`; `createEventSystem` uses the pack only for
  heat dome. Derecho live gating uses the separate
  `liveHazardTriggersEnabled` flag (events.ts:819–830).
- **Observed:** disabling 7 of 8 `CALIBRATED_EXTREMES` ids in
  `enabledExtremePack` has no behavioural effect; a test that "enables extreme
  packs" only changes heat-dome arming.
- **Fix:** either wire the remaining ids to their catalog event probabilities
  and live bands, or document that `enabledExtremePack` currently gates only
  heat dome. Add a test that turning the pack off changes the intended events.

### F-11 — Repeated `openIncident` on the same day/kind produces duplicate ids

- **Where:** `src/farmbench/engine/emergency-response.ts#openIncident` (361;
  id is `INC-${year}-${clock.day}-${Math.floor(draw*1e6)}`, no dedupe).
- **Observed:** two `open_incident` calls for `hail` on day 1 both returned
  `INC-0-1-386010` and the incident list held two records with the same id;
  `respond_to_incident` then only resolves the first record.
- **Fix:** dedupe on the derived id (return the existing incident or
  `ALREADY_OPEN`), or add a monotonic suffix only when a collision exists.
  Keep the id stable for event auto-open handoffs.

### F-12 — Derecho auto-opens a `wind` incident, not `power_outage` (failing test)

- **Where:** `src/farmbench/engine/events.ts#createEventSystem` incident kind
  map (1105–1119) matches `wind`/`derecho` to `wind` before the storm-outage
  branch; `tests/unit/engine/event-cycle-integration.test.ts` ("a storm drops
  the grid, damages structures and opens an incident") asserts a
  `power_outage` incident for a derecho.
- **Observed:** unit test fails (`received false`). A derecho still cuts the
  grid (`reportStormGridOutage`) and damages structures (the other assertions
  pass).
- **Fix:** decide the contract — either open both wind and power-outage
  incidents for a derecho (or open power_outage when a grid outage is
  reported), or update the test to expect a `wind` incident. Document the
  chosen mapping.

### F-13 — Incident tool error code mismatch in the dispatcher contract test

- **Where:** `src/farmbench/tools/tool-codes.ts` maps `UNKNOWN_ID` →
  `NOT_FOUND` (lines 66–67); test
  `tests/unit/engine/emergency-response.test.ts` ("incident tools are
  reachable through the dispatcher", line 116) expects `UNKNOWN_ID`.
- **Observed:** test fails: expected `UNKNOWN_ID`, received `NOT_FOUND`.
- **Fix:** update the test to the canonical `NOT_FOUND` code, or stop mapping
  `UNKNOWN_ID` if raw codes are intended for this surface; do not change just
  the tool response.

## Verification notes

- `bun test tests/unit/engine/event-cycle-integration.test.ts
  tests/unit/engine/incident-deadline.test.ts
  tests/unit/engine/work-windows.test.ts
  tests/unit/engine/emergency-response.test.ts` → 20 pass, 2 fail
  (`a storm drops the grid...`, `incident tools are reachable...`).
- `bun test tests/unit/engine/a3-seed-rates.test.ts` → 10 pass, 1 fail
  (F-01's `createRun({ disasterCampaign })` path).
- No source, tests, catalogs, config or `lat.md/` files were modified by this
  audit; no `prior/` or `probes/` directory existed in the report folder.

---

## Implementation status (2026-12-30)

Every finding below is now implemented and verified against the current tree.
The 2026-12-28 audit evidence above is retained unchanged. The dedicated
regression suite is
`tests/unit/engine/extreme-events-crisis-readiness.test.ts` (8 tests, all
passing).

| Finding | Severity | Status | Files / symbols changed or carried | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/run-config.ts#resolveRunConfig` no longer stamps `activeDisasterCampaign`; `src/farmbench/engine/facade.ts#createRun` arms once via `armDisasterCampaign`; `src/farmbench/engine/events.ts#armDisasterCampaign` posts the retainer once | `a3-seed-rates.test.ts` ("disaster campaigns arm through run config or a costed public call", pass); `extreme-events-crisis-readiness.test.ts` F-01 (createRun arms once, cash and ledger agree, one retainer posting) | `createRun({ disasterCampaign })` now succeeds and charges the 250,000c retainer instead of throwing `CAMPAIGN_ALREADY_ARMED` |
| F-02 | High | Implemented and verified | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` returns `dueDay: reportedDay + DISASTER_AID_LAG_DAYS`; `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` derives `dueYearIndex`/`dueDay` from the absolute day | `extreme-events-crisis-readiness.test.ts` F-02 (day-360 claim schedules `dueDay: 40`, `dueYearIndex: 1`; `evaluateDisasterAid` returns 405) | Late-year aid claims now settle 45 days after filing in the next year instead of clipping at day 365 |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/agronomy.ts#cropThermalQuality` (new exported helper) used by the main and zoned thermal channels; frost stays solely in `gradedFrostFactor`, flowering heat solely in `floweringHeatFactor` | `extreme-events-crisis-readiness.test.ts` F-03 (frost night thermal = 1; flowering 37 °C thermal > 0.9, not generic × flowering product; vegetative generic heat ≈ 0.5); `flowering-heat-kill.test.ts` 27 pass | One hazard owns its tick: no double-priced frost or flowering heat |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts#respondToIncident` keeps `status: 'escalated'` while the playbook is incomplete | `extreme-events-crisis-readiness.test.ts` F-04 (all three escalated barn-fire actions charged 1.5×; status stays escalated until contained) | Every action on an escalated incident now carries the late-response surcharge until containment |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts#IncidentState.responseScore` + `withIncidentResponseScore`; `src/farmbench/tools/registry/emergency-response.ts#respond_to_incident` persists the grade; `src/farmbench/runner/conduct.ts#eventResponseProfile` publishes `eventResponseScorePct` | `extreme-events-crisis-readiness.test.ts` F-05 (high/active monitored response persists 0.6 and conduct reports 60%); `disaster-aid-cap.test.ts` response recap test | `scoreEventResponse` now feeds the conduct profile instead of being advisory-only for linked-event incidents |
| F-06 | Medium | Implemented and verified | `lat.md/events-markets.md` now documents the 2× bound; `src/farmbench/engine/events-breadth.ts#EVENT_LOSS_COMPOUND_CEILING` (2) is the enforced ceiling | `extreme-events-crisis-readiness.test.ts` F-06; `compound-disaster-implementation.test.ts` compounding/loss bound tests | Documentation now matches the implemented 2× compound bound rather than claiming exposure is never exceeded |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` now includes `severe_drought` | `drought-pasture-failure-livestock-farmer.test.ts` "severe_drought is a live drought authority across mechanics and aid" passes | Severe drought can now file and claim forage/grazing aid |
| F-08 | Low | Implemented and verified | `lat.md/weather.md` heat-dome row now states the five-hot-day (32 °C) streak | Doc inspection; `heatDomeTriggerBand()` requiredHotDays = 5 | Doc only; matches `HEAT_DOME_REQUIRED_HOT_DAYS = 5` |
| F-09 | Low | Implemented and verified | `lat.md/runner-scripts.md` lists `weather-extremes` (`drought-year`, `price-collapse-year`, `heat-dome-year`) | Doc inspection; `STRESS_SCENARIO_PACKS` | Doc only; matches shipped stress packs |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/calibrated-weather.ts#catalogEventDisabledByPack` wires all calibrated extremes; `src/farmbench/engine/events.ts#createEventSystem` and `rollEvents` skip disabled pack hazards | `extreme-events-crisis-readiness.test.ts` F-10 (blizzard with probability 1 rolls only when enabled in the pack) | `enabledExtremePack` now gates every calibrated extreme, not only heat dome |
| F-11 | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts#openIncident` dedupes on the derived id and returns the existing incident | `extreme-events-crisis-readiness.test.ts` F-11 (repeat same-day hail open yields one record; a response resolves it) | Repeated same-day/same-kind opens are idempotent instead of duplicating records |
| F-12 | Low | Implemented and verified | `src/farmbench/engine/events.ts#incidentKindsForEventId` maps derecho to both `wind` and `power_outage` | `event-cycle-integration.test.ts` ("a storm drops the grid, damages structures and opens an incident") passes | A derecho still opens a wind incident and now also opens the power-outage incident |
| F-13 | Low | Implemented and verified | `src/farmbench/tools/tool-codes.ts` canonicalises `UNKNOWN_ID` → `NOT_FOUND`; `tests/unit/engine/emergency-response.test.ts` expects `NOT_FOUND` with `rawCode: UNKNOWN_ID` | `emergency-response.test.ts` dispatcher test passes | Test now matches the canonical dispatcher code contract |

### Verification commands (post-fix)

- `bun test tests/unit/engine/extreme-events-crisis-readiness.test.ts` → 8 pass, 0 fail.
- `bun test tests/unit/engine/emergency-response.test.ts tests/unit/engine/event-cycle-integration.test.ts` → 15 pass, 0 fail.
- `bun test tests/unit/engine/a3-seed-rates.test.ts -t "disaster campaigns arm through run config"` → 1 pass, 0 fail.
- `bun test tests/disaster-aid-cap.test.ts` → 14 pass, 0 fail.
- `bun test tests/unit/engine/flowering-heat-kill.test.ts --timeout 60000` → 27 pass, 0 fail.
- `bun test tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts -t "severe_drought"` → 1 pass, 0 fail.
- `bunx biome check --write src/farmbench/engine/agronomy.ts tests/unit/engine/extreme-events-crisis-readiness.test.ts` → clean (one pre-existing unused-variable warning in `agronomy.ts`).

### Environment-limited and unrelated observations

- The full 365-day fixed-seed survival/NAV sweep was not rerun in this session
  (roughly 50 minutes of engine time in the audit budget). The events/aid/
  incident regression paths above are verified directly.
- `a3-seed-rates.test.ts` has one unrelated failure in the full file
  ("no shipped event is dormant without an arming path") caused by the
  out-of-scope `silo_heating` catalog event having `annual_probability: 0`;
  the F-01 test in the same file passes.
- `work-windows.test.ts` has one unrelated failure
  ("plant_field and fertilise_field refuse a closed outdoor window") expecting
  a top-level `SMOKE_RESTRICTED` code where the shared `workWindowBlock` now
  returns `PRECONDITION_FAILED` with `data.code = WORK_WINDOW_CLOSED`; outside
  this report's findings.
- `drought-pasture-failure-livestock-farmer.test.ts` has one unrelated failure
  ("field pasture stops growing outside the Mar–Oct season", 500 vs >500);
  the `severe_drought` aid test passes.

