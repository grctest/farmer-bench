# Findings and fixes — heat-dome-extreme farmer

Severity-ranked findings from a source-verified audit of the catalogued-heat-dome operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, `scripts/`, tests, and catalog JSON. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Module not found` failures on most `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `heat_dome` band in `CALIBRATED_EXTREMES` and all three extreme helpers have no production caller; no extreme-pack configuration exists. | 2–4 |
| F-02 | **Critical** | Live event is generic `heat_wave` with a different id, trigger (`weather`), 0.15 probability and 10-tick (2.5-day) duration; no temperature condition. | 2, 3 |
| F-03 | **Critical** | Scored year is `yearIndex 0`, forced to `neutral`; `climate-heat` and `applyClimateRegime`'s +4 °C never apply; `get_climate` returns `regime:null`. | 1, 2 |
| F-04 | High | Dome's 5–10%/day band unused; generic `heatStressFactor` is stage-blind; `floweringHeatYieldFactor` dead and its stage strings are not in `CropStage`. | 4, 6 |
| F-05 | High | `compoundEventFactor` is a listed unused export; no shipped campaign has a heat step; agronomy applies event flags independently. | 5 |
| F-06 | High | No enabling observation: no trigger/interval/magnitude/outlook read; 7-day forecast cap; event stage reveal is retroactive; no heat response tool. | 1, 3 |
| F-07 | Medium-High | Magnitude table keys `heat_wave`, not `heat_dome`; `eventLossCents` reaches money only for fire and machinery claims. | 4, 6 |
| F-08 | Medium | Fatal heat gate is a single-day ≥36 °C check mislabeled "consecutive"; `scoreEventResponse` and `stageForTick` are unused exports. | 3, 4, 6 |
| F-09 | Medium | Heat-linked assistance is feed/grazing aid and prevented planting only; no crop heat indemnity for this persona. | 6 |
| F-10 | **Critical** | No fixed seed is profitable; dome strategy cannot move NAV; no dome driver, scenario family, counterfactual, or profitability floor. | 7 |
| F-11 | Info (works) | Field/forecast/climate/event reads, seeded event records and notices, generic heat stress → quality → bushels, heat-kill + replant of failed stands, 1460-tick clock, dual-basis scoring. | all |
| F-12 | Info (environment) | Runtime probes blocked by injected EIO; findings are source-verified plus committed artifact. | all |

---

## F-01 — Critical — calibrated dome table and extreme helpers are inert

- **Evidence:** `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:232-306`) defines `heat_dome` at `:261-270` with trigger `above 35 C for at least 5 July days`, `returnIntervalYears {min:6,max:6}`, and bands `cornPollinationLossPerDay [0.05,0.1]`, `livestockHeatMortality [0.015,0.015]`. `extremeAnnualProbability` (`:309-317`), `extremeEnabled` (`:320-325`), and `extremeSeverityMidpoint` (`:328-340`) have no callers in `src/` or `scripts/`; the only non-definition readers are `tests/unit/engine/calibrated-weather.test.ts:100-127` and a `severe_drought` return-interval lookup in `scripts/calibration-report.ts:970-981`. `enabledExtremePack` occurs nowhere outside the `extremeEnabled` signature. [[lat.md/events-markets#Markets and risks#Events]] presents these as the live calibrated extremes and opt-in packs.
- **Effect:** the persona's entire premise — a banded, 1-in-6, opt-in catalogued dome — has no bearing on a run. The heat-dome band itself is not even band-asserted in the unit test (it checks `severe_hail`, `derecho`, `blizzard`, and `early_autumn_freeze`).
- **Fix:** make the table authoritative at load: give `RunConfigState` an `enabledExtremePack: string[]`, plumb it through `run-config.ts`/CLI/scenarios, and call `extremeEnabled(definition.id, pack)` plus `extremeAnnualProbability('heat_dome')` in `createEventSystem` (`events.ts:84-143`) instead of reading an unrelated catalog constant. Add a seeded test that a pack-enabled run rolls `heat_dome` at the published interval and that a disabled run never does.

## F-02 — Critical — the live `heat_wave` is not the catalogued dome

- **Evidence:** `catalog/data/events/events.json:157-165` defines `heat_wave` with `trigger: 'weather'`, `annual_probability: 0.15`, `duration_ticks: 10`, severity `high`, no magnitude band. `createEventSystem` fires it from `uniform(seed,'events',day,rngPhaseCoordinate(...)) < tickProbability` (`events.ts:96-123`) with `tickProbability = 1-(1-p)^(1/1460)`; weather/temperature is never read. Four phases per day (`PHASES_PER_DAY`) makes 10 ticks = 2.5 days. There is no `heat_dome` row in the events catalog.
- **Effect:** the event can appear for a seed, but not because temperatures met a band, not for five days, and not at the calibrated 1-in-6 interval. It applies no crop effect anywhere (agronomy's `isEventActive` calls at `:521-530,779-788,939-943,1080-1084` name drought, frost, flood, hail, pest_outbreak only).
- **Fix:** add a real `heat_dome` catalog definition (or alias the ids) with a temperature-based trigger evaluated in the weather/agronomy tick, `duration_ticks ≥ 20`, and `annual_probability` derived from F-01; have `createEventSystem` arm it only when the hot-day accumulator fires, and keep `heat_wave` as an explicitly separate generic event. Add a test that a seeded >35 °C × 5-day stretch produces exactly one `heat_dome` record and no cold-season dome.

## F-03 — Critical — the scored year cannot have a climate regime

- **Evidence:** `climateRegimeForYear` returns `'neutral'` when `yearIndex === 0` (`weather.ts:402-410`); `advanceClimateState` returns unchanged state for year zero (`:554-568`); `createClimateSystem` is wired with the catalog (`systems.ts:144`) but cannot override that. `get_climate` documents and returns `regime:null` in year zero (`tools/registry/advanced-systems.ts:1623,1635-1641`). `climate-heat` (0.08/year, +2.5 °C, `regimes.json:49-63`) and `applyClimateRegime`'s `heat` case (+4 °C, `weather.ts:630-635`) are therefore multi-year-only. [[lat.md/weather#Weather and climate#Climate regimes]]
- **Effect:** `weatherForRunDay` (`:956-971`) applies neutral weather on every day of the scored 365-day season; the persona cannot read or exploit a hot regime, and planning "when the regime allows" is impossible.
- **Fix:** either allow an opt-in year-zero regime via run config (keeping default goldens neutral and updating comparison contracts in [[lat.md/architecture#Architecture#Rulesets and comparability]]) or decouple a season-scale dome outlook from the multi-year regime clock. Surface the chosen regime through `get_climate` and `buildObservation` before any impact tick.

## F-04 — High — calibrated impact band unused; stage-specific heat helper dead and mis-keyed

- **Evidence:** the dome band `cornPollinationLossPerDay [0.05,0.1]` (`calibrated-weather.ts:266`) has no reader; `extremeSeverityMidpoint` is test-only. Live damage is `heatStressFactor(tMaxC, upperTempC ?? 32)` (`yield.ts:58-67`) applied uniformly in `agronomy.ts:891-898` and accumulated via `phenology.ts:341-379` → `crop-completion.ts:1326-1373` → `biologicalYield` (`:786-789`). `floweringHeatFactor` (`timing-curves.ts:231-242`) has no callers; `floweringHeatYieldFactor` (`:457-475`) is referenced only by `tests/unit/engine/calibrated-agronomy.test.ts:15,89-98`. `FLOWERING_HEAT_RULES` stages `VT_R1`/`R1_R2`/`anthesis` (`:432-454`) are incompatible with the live `CropStage` union (`phenology.ts:6-13`), and corn/soybean `upper_c = 30` while the dome band triggers at 35 °C.
- **Effect:** no stage-specific pollination blast, no use of the 5–10%/day band, and a latent no-op even if the helper were wired unchanged. Generic hot days still reduce yield, so heat is not zero — but the dome band is.
- **Fix:** add `hotDaysAbove35C` to the stand seam; change `FLOWERING_HEAT_RULES[*].stage` to `'flowering'`; call `floweringHeatYieldFactor` from the agronomy thermal-quality fold and validate it against `extremeSeverityMidpoint('heat_dome', 'cornPollinationLossPerDay')`; accumulate a `domePollinationLossPct` that reaches `cumulativeQuality` and harvest reconciliation.

## F-05 — High — compounding is dead and no campaign contains heat

- **Evidence:** `compoundEventFactor` (`events.ts:413-419`) has no callers and is listed in `scripts/unused-exports-baseline.json:65`. `CompoundDisasterKind` admits `heat_wave` (`weather.ts:978`), but `COMPOUND_DISASTER_CAMPAIGNS` (`:1002-1064`) defines only `derecho_recovery` and `wet_spring_chain`; neither has a heat step and there is no `heat_dome` kind. Agronomy applies event flags independently (`agronomy.ts:521-530,779-788,928-961,1002-1018,1124-1146`) without an active-count multiplier. `buildObservation` emits one alert per event (`observe.ts:886-892`) with no compound readout.
- **Fix:** count distinct active events (including `heat_dome`) per tick in `createAgronomySystem`, multiply a bounded `compoundEventFactor` into `physicalQuality`/`thermalQuality`, persist it for audit, and remove the symbol from the unused baseline. Add a shipped `heat_dome_compound` campaign with a `heat_dome` kind and a scenario hook; expose the factor in observation.

## F-06 — High — no enabling observation, no lead time, no heat action

- **Evidence:** `FieldObservation` (`observe.ts:172-190`) and `get_field_status` (`tools/registry/observability.ts:158-182`) carry soil/GDD/stage but no temperature, hot-day count, trigger, interval, or dome status. `get_events` (`tools/registry/events.ts:18-91`) returns records with stage/magnitude but no calibrated bands; `eventStage` reveal/warning offsets (`events-breadth.ts:79-84`) precede a record that is only created at onset (`events.ts:134-135`). `get_weather_forecast` caps `days` at 7 (`tools/registry/observe.ts:420-431`). `profit-opportunities.ts` and `profitLeversToolEntries` have no heat entry; a source-wide search finds no heat-mitigation tool.
- **Effect:** an agent cannot perceive the dome before impact, cannot learn its return interval from tools, and has no action to take even if it could. [[lat.md/tool-domains#Tool domains#Schema fallbacks]] and `input-schema-fallbacks.ts#fallbackArgKeysFor` (`:240-247`) show how a new read tool would be projected to providers; `get_climate` is notably absent from `input-schema-fallbacks.json`.
- **Fix:** add `get_extreme_outlook` to `eventsToolEntries` and the fallback JSON; add `domeTriggerMet`, `domeReturnIntervalYears`, `hotDaysAbove35C`, and `heatOpportunityWindow` to `FieldObservation`/`buildObservation` with `enablingTool`; create event records at reveal tick; add a priced heat-response tool with real state mutation.

## F-07 — Medium-High — event magnitude is reporting-only for heat

- **Evidence:** `EVENT_MAGNITUDES` (`events-breadth.ts:15-45`) has `heat_wave: {low:0.5,high:1.1}` (`:19`) but no `heat_dome`; `eventMagnitude` falls back to severity (`:49-55`). `eventLossCents` (`:109-121`) is called only for `fire` in `events.ts:147-170` and for machinery-matched non-crop claims in `non-crop-insurance.ts:475-494`. [[lat.md/events-markets#Markets and risks#Event magnitude and breadth]] describes these as loss estimates.
- **Fix:** key the band on the same id the event system emits, route `eventLossCents` through the dome band in the crop-loss/indemnity path, and assert a seeded heat loss amount matches the published magnitude band.

## F-08 — Medium — fatal heat gate and event staging helpers are inconsistent/dead

- **Evidence:** the kill gate at `agronomy.ts:1099-1107` checks only the current day's `tMaxC >= upperTempC + 6` (36 °C for corn, whose `upper_c = 30`) plus a prior `thermalQuality < 0.9`; its comment claims "Consecutive extreme heat" but no streak state is read. `scoreEventResponse` (`events.ts:393-410`), `stageForTick` (`:342-363`), `rollEvents` (`:59-81`), and `isEventRevealed` (`:369-377`) have no callers; the first three appear in `scripts/unused-exports-baseline.json:65,68,69`.
- **Fix:** gate the kill on the hot-day accumulator and an active `heat_dome` event; wire `scoreEventResponse` into settlement through a real response tool, and remove or consolidate the unused staging helpers so one staging implementation is live.

## F-09 — Medium — no crop heat assistance path

- **Evidence:** `DISASTER_AID_KINDS = ['feed','grazing']` (`disaster-aid.ts:7-9`); `FORAGE_DISASTER_EVENTS` includes `heat_wave` (`:12-19`) but only for forage. `PREVENTED_PLANTING_EVENT_IDS` accepts `heat_wave` (`insurance-engine.ts:28-36`) but pays only when planting was prevented. `indemnityCents` (`:163`) has no heat-yield claim path. [[lat.md/information-programs#Information, programs, and insurance#Insurance]]
- **Effect:** a heat-blasted standing corn crop cannot claim a heat loss; the persona's "disaster assistance where applicable" clause has no applicable program.
- **Fix:** add a state-derived heat-yield indemnity keyed to `heat_dome` with a 72-hour notice and measured stand loss, keeping caller-supplied amounts out of the path (consistent with the post-v2 remediation described in [[lat.md/agent-readiness#Agent readiness audits#Post-v2 remediation pass (current implemented state)]]).

## F-10 — Critical — no profitable fixed seed and no dome strategy benchmark

- **Evidence:** `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot; `README.md:3-7,48` and [[lat.md/validity-evidence#Validity evidence#Baselines]] say no profitability floor is enforced and economics need external calibration. `LIFECYCLE_DRIVERS` (`runner/lifecycle-drivers.ts:59-160`) and `DRIVER_BANDS` (`:197+`) have no heat driver; `SCENARIO_FAMILIES` (`runner/scenario-library.ts:232-263`) has no dome family.
- **Effect:** with F-01–F-06 open, a dome-aware plan and a naive plan make the same decisions, so NAV is identical; even after wiring, no published band proves heat-aware play wins.
- **Fix:** after F-01–F-08 land, add a `heat_dome_response` driver/scenario and a seeded dome-vs-control counterfactual on NAV; enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Validity#Calibration and performance]]).

## F-11 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` (`tools/registry/observability.ts:91-127,1238`), `get_weather_forecast` (`tools/registry/observe.ts:412-417`), `get_events` / `get_events_summary` (`tools/registry/events.ts:18-91`), and `get_climate` (`tools/registry/advanced-systems.ts:1614-1645`) are registered, phase-safe reads.
- Seeded event records and notices are real state (`events.ts:96-142,227-246`); trafficability, flood/hail/drought event multipliers, and per-day heat stress mutate soil, quality, and stands (`agronomy.ts:779-802,891-898,1002-1018,1124-1151`).
- Heat-killed stands carry `deathCause:'heat'` and are replantable through the existing `failed`-stand gate (`agronomy.ts:1099-1122`; `crop-completion.ts#applyCropWorkOrderCompletion`), and harvest settles graded lots from `cumulativeQuality` (`crop-completion.ts:786-818`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), dual-basis scoring (`scoring.ts#scoreFarmRun`), and standard/ruleset separation ([[lat.md/architecture#Architecture#Rulesets and comparability]]) hold.
- Worker heat hazard is live though outside this persona: `HEAT_STRESS_TEMP_C = 32` and `heatInjuryFactor` (`safety-system.ts:33-38`) are applied at `labor-system.ts:686`.

## F-12 — Info (environment) — runtime verification blocked

- `farmbench --help`, `catalog check`, a weather-only import probe, and dispatcher probes were retried across all available `bun` binaries and failed with `EIO reading ...` / `Module not found "src/farmbench/cli.ts"` at module load. No live model provider was invoked. All behavioral findings above are source-verified; profit uses the committed artifact. Re-run the fixed-seed probes after the environment's EIO injection is lifted.

## Recommended fix order

1. **F-01, F-02, F-03** — give the dome a real catalog identity, probability, trigger, and pack wiring, and make the scored year able to expose it. Nothing else can be tested until a `heat_dome` event actually exists.
2. **F-04, F-06** — wire the calibrated 5–10%/day impact band into stage-aware quality, fix the `CropStage` vocabulary mismatch, and surface trigger/band/outlook plus an enabling action before impact.
3. **F-05, F-07, F-08** — make compounding and event magnitude settle real losses, replace the single-day kill gate, and score event response.
4. **F-09** — add a crop heat indemnity if the persona is meant to recover cash after a dome loss.
5. **F-10** — rebalance economics, enforce a profitability floor, publish a dome-response driver band, and verify a dome-aware agent beats a naive planter on `--seed 1` when runtime probes are available.
