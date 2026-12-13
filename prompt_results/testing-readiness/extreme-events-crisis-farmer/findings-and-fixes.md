# Findings and fixes (ranked)

Counts: **Critical 0, High 1, Medium 6, Low 4.** All findings are source-verified (file:line); runtime **not re-probed** (no dispatcher probe, test suite or model provider authorized). "Accepted today" means the source conditions cannot reject it, proven by inspection.

## E-01 (High) Compound disaster campaigns never expire and re-fire every year

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts#createEventSystem` campaign block (875-916), `#armDisasterCampaign` (689-737); `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule` (215-245); `src/farmbench/tools/registry/events.ts#arm_disaster_campaign` guard (309-336), `#get_disaster_campaign` (194-238).
- Why: `runConfig.activeDisasterCampaign` is written at `events.ts:678,733` and never cleared. Steps match on day-of-year only (877-882) and event ids include the current year, so a 250 000-cent campaign re-triggers every year forever. The "only one campaign may be active" guard computes `stillRunning = state.clock.day <= lastStep.endDay` with no year (`registry/events.ts:313-323`), so a finished campaign blocks a new one again at the start of the next year, and `get_disaster_campaign` reports `active: true` indefinitely. Steps projected past day 365 are never active (`activeCompoundDisasters`, 248-259) but still extend the block.
- Exact fix: persist `startYearIndex` with the campaign; compare absolute days (`absoluteRunDay`) in the guard, the read tool and the trigger; clear or mark the campaign complete after the last step's absolute end; validate every projected step stays inside the arming year.
- Regression: positive - a year-0 campaign does not trigger in year 1 and no longer blocks a year-1 arm after its last step; negative - each step fires exactly once on its scheduled day in the arming year and the retainer is charged once.

## E-02 (Medium) Event-response quality is never persisted or scored

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts#scoreEventResponse` (1385-1402); `src/farmbench/tools/registry/emergency-response.ts` (72-92); `src/farmbench/runner/conduct.ts#deriveConductProfile`.
- Why: the response score exists only in one tool envelope. No state field or system stores it, conduct has no event/incident-response input, and rankability telemetry never reads it. The documented "scored for response quality" (`lat.md/events-markets.md:35`) is not implemented; ignoring events costs only physical losses.
- Exact fix: persist a bounded response record (incident/event id, response, score, clock) on the incident or a dedicated seam, validate it in `assertIncidentState`, and fold it into `deriveConductProfile` and rankability telemetry; or delete the claim from the docs.
- Regression: positive - a mitigated incident records 1.0 and an ignored one 0, and conduct changes accordingly; negative - a run without incidents keeps conduct unchanged.

## E-03 (Medium) `eventLossCents` can exceed the quoted exposure

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events-breadth.ts#eventLossCents` (128-149); fire caller `src/farmbench/engine/events.ts:938-943`.
- Why: the value is `exposure × min(1, magnitude) × compoundFactor` with `compoundFactor` up to 2, so it can return 2× exposure. `lat.md/events-markets.md:53` says it "never exceeds the quoted exposure". The fire path passes a real compound factor with a 120 000-cent exposure, so it can charge 240 000.
- Exact fix: `exposure × min(1, magnitude × factor)` or clamp the result to `exposure`; if 2× is intended, correct the doc and rename the parameter to an exposure multiplier.
- Regression: positive - magnitude 1 with factor 2 returns exactly exposure after the fix; negative - no-factor and factor-1 results are unchanged.

## E-04 (Medium) Heat-dome band multiplies the generic flowering-heat loss

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (174-195); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (690-696); `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` heat_dome (350-363).
- Why: on a dome day the generic corn flowering-heat factor (2-4%/day) is multiplied by `1 - domeLossPerDay` (7.5%/day), and `thermalQuality` also applies `heatStressFactor` (`agronomy.ts:1601-1607,1974-1984`). The calibrated band was defined as the dome's pollination loss, so the same hot-day injury is priced more than once; the composition is undocumented.
- Exact fix: on dome-active days use one authority, e.g. `Math.max(genericFactor, 1 - domeLossPerDay)` or let the dome band replace the generic rule; document the ownership of pollination loss.
- Regression: positive - a 35 °C dome day returns exactly the dome band; negative - a non-dome hot day and a non-flowering stage are unchanged.

## E-05 (Medium) 45-day disaster-aid receivable lag is clamped to day 365

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (525); `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` (281-283, 335).
- Why: `dueDay = min(365, reportedDay + 45)` and the tool re-derives the year from that clamped day, so a day-340 claim is payable on day 365 after 25 days while the result still reports `lagDays: 45`.
- Exact fix: keep an absolute due day (`absoluteRunDay(year, reportedDay) + 45`) in the engine and normalize year/day only in the tool; derive `lagDays` from the difference.
- Regression: positive - a day-340 claim schedules year+1 day 20 and reports 45 days; negative - a day-100 claim remains day 145 of the same year.

## E-06 (Medium) Difficulty shock scaling has two authorities; supply shocks bypass the resolver

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` (290-293); `src/farmbench/engine/run-config.ts#shockFrequencyMultiplierFor` (374-387); `src/farmbench/runner/difficulty.ts#applyDifficultyToState` (112-160), `#applyDifficultyToCatalog` (167-190); `src/farmbench/runner/scenario-library.ts:19-20`.
- Why: events use the canonical resolver (tier fallback 1/1.5/2.5) while supply shocks read the stored 0..1 value or 1, so hard/stress scale the two hazard classes differently. The two public `applyDifficulty*` helpers re-apply capital/parcel/shock knobs that the production path (`run-config.ts#applyRunConfigToState` + resolver) already applies; they are imported but unused in scenario-library.
- Exact fix: use `shockFrequencyMultiplierFor(state.runConfig)` in `advanceSupplyShocks`; delete or clearly document the duplicate helpers and assert no double composition.
- Regression: positive - a hard run rolls both events and supply shocks at 1.5×; negative - standard and a stored multiplier of 1 are unchanged.

## E-07 (Medium) Incident invariant is weak; deadlines and machinery state are lossy

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants-extra.ts#assertIncidentState` (1953-1974); `src/farmbench/engine/emergency-response.ts#incidentAlerts` (734-760), `#openIncident` (361-426), `#applyPlaybookAssetEffect` (254-264), `#respondToIncident` (493-499).
- Why: the invariant checks only id/kind/openedDay/actions-cap/`lossPosted`; `openedYearIndex`, `status`, action records, `lossCount`, deadline keys and event/severity/tick fields are unchecked. Alerts report `openedDay + deadlineDays` without a year (and can exceed 365). The flood `move_machinery` action rebuilds `machinery` without spreading the old object, erasing `operatorQualifiedTiers` (`types.ts:390-394`). A partial response downgrades `escalated` to `open`.
- Exact fix: validate the full incident shape (status enum, year/day pair, playbook action ids, unique bounded deadline keys, loss count 0..4, non-negative ticks); publish an absolute deadline; spread `...state.machinery`; preserve `escalated` unless contained (or document the de-escalation).
- Regression: positive - each corrupt field throws, `operatorQualifiedTiers` survives a flood response, and escalation persists after one action; negative - a normal opened/responded/contained incident passes and its alert names the correct year/day.

## E-08 (Low) Event-expiry boundary differs across consumers

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts#isEventActive` (460-471) vs `src/farmbench/engine/non-crop-insurance.ts:673-677` and `src/farmbench/engine/disaster-aid.ts:146-149`.
- Why: hazards use exclusive expiry, insurance/aid treat the expiry tick/day as covered. A loss at exactly `expiresAtTick` is active for one and inactive for the other.
- Exact fix: share one `eventActiveAtTick(event, tick)` predicate with an inclusive-start/exclusive-expiry contract (or document per-consumer boundaries).
- Regression: positive - a tick exactly at expiry is consistently inactive everywhere; negative - the tick before expiry is active everywhere.

## E-09 (Low) Heat-dome threshold doc mismatch

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` (536) vs `lat.md/weather.md:13`.
- Why: the code requires 5 hot days at 32 °C; weather.md says 1 day (events-markets.md correctly says five). The calibrated extreme trigger is declared as 35 °C for 5 days and marked aspirational (`calibrated-weather.ts:350-363`).
- Exact fix: correct `weather.md` to the 5-day live band (keeping the aspirational 35 °C note), or change the constant and its band tests if 1 was intended.
- Regression: documentation-only; a band test should assert `heatDomeTriggerBand().requiredHotDays` equals the value the docs publish.

## E-10 (Low) Duplicate event authorities

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/events.ts#rollEvents` (500-522) and `EVENT_CATALOG` (484-497); `#stageForTick` (1334-1355) vs `src/farmbench/engine/events-breadth.ts#eventStage` (83-107); `src/farmbench/engine/work-windows.ts#isEventActive` (49-60).
- Why: `rollEvents` is a divergent 4-event roller with no production caller; two staging functions implement the same ladder; work-windows copies the activity predicate. Divergence here changes what an agent is told versus what the engine does.
- Exact fix: delete or reimplement `rollEvents` on the live catalog draw; keep one staging function; import `isEventActive` in work-windows.
- Regression: positive - a parity test asserts preview/live trigger ids and staging agree for the same seed/day/phase; negative - the live system output is unchanged.

## E-11 (Low) Scenario and stress-pack documentation drift / aliased family labels

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scenario-library.ts#STRESS_SCENARIO_PACKS` (304-318), `#SCENARIO_FAMILIES` (335-502), `#familyFidelityReport` (548-590) vs `lat.md/runner-scripts.md:39-41`.
- Why: the doc says only `survivalist-difficulty` exists; the source also has `weather-extremes`, which mixes a drought baseline with price-collapse and heat-dome arms. Several family titles (wet spring vs hard winter, rate shock vs input shock) resolve to the same scenario configuration; the duplicate report discloses it but the labels still imply distinct stress.
- Exact fix: update the doc, rename or re-axis the weather-extremes pack, and either retitle aliased families as aliases or give each a distinct scenario.
- Regression: positive - `familyFidelityReport` duplicate count matches the documented count; negative - every family with a distinct title resolves to a distinct configuration hash.

## Verified strengths (no finding)

- Event activity windows are consistently inclusive-start/exclusive-expiry inside the hazard layer; magnitude is ceiling-clamped and stock-out math is min-capped.
- Work-window gating is deterministic, canonical-coded and enables the correct tool.
- Incidents charge once per deadline through ledger once-keys, cap at four losses, and price escalation; ignoring an incident is strictly worse than responding.
- Aid claims are anchored to a persisted filing, a closed document set and a per-event recovery cap; insurance notice/document readiness reads persisted state, never caller attestation.
- The competitor arena is idempotent per day, and the scenario library's rule-immutability allowlist is enforced by `assertScenarioLibrary`.
