# Consequence audit — weather compounding and seasonal legacy

Audit repeated and compound weather exposure and its next-season legacy. Start with current source and catalog truth, not historical findings or plan-prompt prose. The chain under test runs from a seeded storm or regime through immediate field/livestock damage, a second hazard landing on weakened state, snowballing loss, and a persisted soil/water/pest/perennial legacy into the next crop year.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current climate catalog, weather, field-weather, soil, water, pest and perennial engines before consulting `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented weather consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for multi-season legacy and `realism_v1` where zoned fields or climate regimes matter.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after soil/water/crop/herd/structure state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and weather-surface coverage matrix

Coverage is by hazard and legacy state, not by one field id. Record seed, day, regime, field ids, zone ids, herd ids, event ids and any campaign step used in a chain.

| Hazard / authority | Required coverage | Immediate signal | Legacy and settlement focus |
|---|---|---|---|
| Daily weather `src/farmbench/engine/weather.ts#dailyWeather` | Rain, heat, wind, humidity, GDD, seed/day keying | `#validateDailyWeather`, `#weatherForStateRead`, `#weatherForRunDay` | Deterministic replay; regime shifts via `#climateRegimeForYear`, `#advanceClimateState` |
| Compound campaigns `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` | Derecho→outage→flood, hail→wind→replant, flood→outage | `#compoundDisasterSchedule`, `#activeCompoundDisasters` | Second hazard lands on weakened state; no reset between steps |
| Field weather `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | Microclimate, frost floor, drainage, soil water | `src/farmbench/engine/weather.ts#fieldWeather`, `#frostPocketOffsetForProfile`, `#weatherForField` | One tick's values feed soil/water/pest settlement |
| Hail / frost / wind `src/farmbench/engine/weather.ts#hailDamageForField`, `#frostHarvestGate` | Swath, lodging, frost-sensitive work, drift | `#hailSwathIntensity`, `#driftDepositionFactor`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`, `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` | Grade loss and missed window survive repair/replant; field and weather gates agree by parity assertion |
| Soil and water `src/farmbench/engine/soil.ts#updateSoilWithFlux` | Infiltration, runoff, water-filled pore space, trafficability | `#isTrafficable`, `#phosphorusPotassiumRunoffKgHa`; `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, `#stormTileBlowoutProbability` | Compaction/runoff/standing water persist into next season |
| Winter water `src/farmbench/engine/water-rights.ts#winterisationStatus` | Unwinterised irrigated field, freeze/burst | `#burstPipeOutcome`, `src/farmbench/engine/tile-drainage.ts#pondDepthMmForField` | One-time repair record and notice, no silent reset |
| Livestock heat/cold `src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI`, `#COLD_DANGER_WINDCHILL_C` | Heat intake, cold stress, bedding, water freeze | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | Health/housing consequences persist and affect sale gate |
| Pest and perennial legacy `src/farmbench/engine/pests.ts#advancePestPressure` | Weather-driven disease/pest pressure, inoculum | `#pestPressureIncidentView`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#rotationWeedPressure` | Carry-over into later crop years through `#yearsSinceCrop` |
| Perennials `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | Established blocks, yield history, removal | `#recordBlockYield`, `#removeBlock`, `#perennialBlockAlerts` | Multi-year asset loss cannot be reset at year end |
| Forecast / work window `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`, `src/farmbench/engine/work-windows.ts#assessWorkWindow` | Skill-limited forecast, smoke/lightning/trafficability | `src/farmbench/engine/weather.ts#forecastIntervalCoverage`, `src/farmbench/engine/work-windows.ts#workWindowGate`, `src/farmbench/engine/events.ts#WILDFIRE_SMOKE_INDEX` | Forecast is advisory, never a mutation or earlier warning than state allows |

Do not mark any row complete until immediate damage, compounding, spread, year-boundary persistence and valuation have an explicit verdict.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Weather authority: `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForStateRead`, `#weatherForRunDay`, `#validateDailyWeather`, `#fieldWeather`, `#hailSwathIntensity`, `#hailDamageForField`, `#frostHarvestGate`, `#driftDepositionFactor`, `#climateRegimeForYear`, `#advanceClimateState`, `#createClimateSystem`, `#forecastWeather`, `#forecastWeatherWithConfidence`, `#forecastIntervalCoverage`; `src/farmbench/catalog/climate.ts#loadClimateCatalog`; `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`, `#coherentRegimeSequence`.
- Compound events: `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`, `#compoundDisasterSchedule`, `#activeCompoundDisasters`; `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`, `#cellWeatherInputs`; `src/farmbench/engine/events.ts#WILDFIRE_SMOKE_INDEX`.
- Field settlement: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `#isTrafficable`, `#phosphorusPotassiumRunoffKgHa`; `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability`, `#applyTileBlowout`; `src/farmbench/engine/water-rights.ts#winterisationStatus`, `#burstPipeOutcome`; `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `#workWindowGate`.
- Livestock and crop quality: `src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI`, `#COLD_DANGER_WINDCHILL_C`; `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`; `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`; `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct`, `#applyRootFrostExposure`, `#harvestGradeForCrop`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.
- Legacy: `src/farmbench/engine/pests.ts#advancePestPressure`, `#pestPressureIncidentView`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#rotationWeedPressure`, `#yearsSinceCrop`; `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`, `#removeBlock`; `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`; `src/farmbench/engine/phenology.ts#gddForDay`.
- Observation and settlement: `src/farmbench/engine/observe.ts#buildObservation`, `#observationDelta`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `#deepCompactionCarryoverAlerts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.
- Hardened gates (verify each caller): `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`, `#DEEP_COMPACTION_CARRYOVER_ID`, `#DEEP_COMPACTION_ENABLING_TOOL`, `#COMPACTION_PROJECTION_ID`, `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`, `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record seed, day/year, regime, fields/zones, soil water/compaction, stands, herd condition, structures, work orders, insurance cover and opening NAV.
2. **Trigger** — name the reachable exposure or compound step (heat then flood, drought then frost, wind then hail, hail then replant squeeze, heat/cold livestock) and the state path that lands it.
3. **Immediate effect** — identify the first persisted crop, soil, water, herd, structure, work-order or event mutation.
4. **Delayed degradation** — derive repeated-exposure damage, pressure accrual, decay, missed window and repair debt under published clamps with integer settlement.
5. **Spread** — trace the real coupling to neighbouring fields, swath-exposed blocks, shared water/pumps, stored lots, herd cohorts, structures, buyers and shared crew/machine capacity.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover, including soil water/compaction, runoff, tile/pipe repair records, pest pressure, rotation inoculum and perennial yield history.
7. **Observation** — identify the first status/alert/forecast that discloses cause, severity, affected ids, deadline and enabling action before irreversible loss; note forecast intervals are advisory.
8. **Recovery** — identify the reachable paid action (drain, irrigate, repair tile/pipe, replant, cull, protect, dry, restore bedding), its cost, bounded effect and residual damage.
9. **Value and refusal** — trace downgraded grade, heat/frost loss and stressed herd into `harvestGradeForCrop`, sale gates and insurance; no caller label recovers premium value.
10. **Settlement** — reconcile yield/quality loss, input and repair cash, indemnity, liabilities and NAV exactly once across replay.
11. **Bypass attempts** — try caller weather/grade overrides, forecast-as-fact, lot relabel, year rollover, replant reset or insurance claim to erase compound damage.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for weather compounding and legacy |
|---|---|
| 1. Triggerable and reachable | A seeded daily draw, event, campaign step or Night pass reaches each exposure; prose scenarios without a live caller do not count. |
| 2. Immediate and stateful | First effect changes persisted crop, soil, water, herd, structure, work-order or event state. |
| 3. Progressive and bounded | Repeated exposure and compound steps worsen under clamps with integer settlement and no instant reset. |
| 4. Propagating | Damage reaches neighbouring fields, blocks, water/pumps, stored lots, herds, structures and shared capacity via real callers. |
| 5. Persistent | Soil/water/pest/perennial stamps and repair records survive documented ticks, phases and crop years. |
| 6. Observable and actionable | `buildObservation`, forecast intervals, work-window alerts and events disclose cause, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Drain/repair/replant/protect/dry/cull actions are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | Downgraded grade, stressed herd and damaged structures price through the same sale/insurance gates; no caller relief. |
| 9. Settled and durable | Repair cash, yield/quality loss, indemnity and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A multi-season run reaches terminal state without harness faults; support-cost evidence is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Compound, spread and year-boundary matrix

### Mandatory weather cases

| Failure class | Required attempt |
|---|---|
| Heat then flood | Run a heat step on standing crop/soil then a flood step on the weakened field; verify compounding loss and no heal between steps. |
| Drought then frost | Expose a water-stressed stand to frost; verify survival and GDD effects via `gddForDay` and `quarterlyCropGdd`. |
| Wind then hail then replant | Run `wind_hail_flood_replant`-style steps; verify lodging, swath damage, wet field and closed replant window. |
| Hail / frost / snow | Force swath and frost-sensitive work refusals; verify `frostHarvestGateForField` and `assertFrostHarvestGateParity` agree and trace grade loss into `harvestGradeForCrop`. |
| Livestock heat / cold | Push THI/windchill bands; verify intake, water-freeze and health consequences persist to sale gate. |
| Tile / pipe failure | Trigger blowout and unwinterised freeze; verify one-time repair record and notice, not silent reset. |
| Pest / disease carry-over | Raise weather-driven pressure and verify `rotationPathogenPressure`/`rotationWeedPressure` into later years. |
| Perennial loss | Damage an established block and verify `perennialBlockFactor` and yield history survive removal decisions. |
| Forecast misuse | Use a provisional forecast as executed weather; verify no mutation before the signal resolves. |
| Compaction advisory | Raise deep compaction and verify `deepCompactionCarryoverAlerts` persist it under `DEEP_COMPACTION_CARRYOVER_ID` while `COMPACTION_PROJECTION_ID` stays advisory-only. |

### Delayed degradation, spread and snowballing

Prove or refute: a second hazard on already damaged state produces a larger loss than either alone; a swath reaches neighbouring fields while others are spared; a failed pump spreads water loss to stored lots and herd water; runoff and compaction survive into the next crop year; pest inoculum and weed pressure carry across rotation; a perennial block damaged this year prices lower next year even after care. Report advisory-only helpers with no settlement caller as gaps.

### Year-boundary checks

At day 365/year rollover and into a 730-day run, verify no reset of soil water/compaction, runoff, tile/pipe repair records, pest pressure, rotation inoculum, perennial yield history or herd condition. Confirm `settleFieldWeatherAndSoil`, `advancePestPressure`, `computeNav` and `assertStateInvariants` read the same persisted legacy in the new year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for storm onset, swath, frost window, heat/cold band, trafficability, smoke/lightning, blowout, burst pipe, pest pressure and perennial alerts; record `enablingTool` and whether it resolves.
- Compare drainage, irrigation, tile/pipe repair, replant, bedding/protection, drying and cull as recovery actions. Reconcile cost, bounded gain and residual damage.
- Trace damaged grade through `harvestGradeForCrop`, `rootFrostExposureLossPct`/`applyRootFrostExposure`, `computeNav` and insurance; verify buyer refusal uses the same truth.
- Attempt to erase legacy by caller weather/grade override, treating a forecast as fact, lot relabel, replant reset, ownership transfer or year rollover. No path may restore premium value or clear persisted damage.
- Verify `forecastWeatherWithConfidence` intervals and `forecastIntervalCoverage` remain projections and never mutate production, health, inventory, quality or cash.
- Verify duplicate event, blowout, burst-pipe, replant and claim hooks cannot double-post cash or double-clear state under replay.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Heat then flood on the same field | Compound loss exceeds single hazard; no silent heal between steps. |
| N2 | Drought then frost | Stressed stand suffers measurable survival/GDD loss that persists. |
| N3 | Hail swath plus wind and replant squeeze | Neighbouring fields differ; replant window closes and loss persists. |
| N4 | Livestock heat/cold beyond bands | Intake/health consequences reach sale gate and survive the day. |
| N5 | Ignore tile blowout and winter burst | One-time repair record, notice and cash post; no phantom reset. |
| N6 | Carry soil/pest/perennial legacy across rollover | No silent year-boundary clearing; next-season value reflects damage. |
| N7 | Treat forecast as fact or relabel damaged grade | Forecast never mutates; `callerAttestationIgnoredArgs` discards caller weather/grade override. |
| N8 | Invoke frost and compaction gates on the same field | `assertFrostHarvestGateParity` holds and `deepCompactionCarryoverAlerts` persist carryover; planting-day fitness still governs replant, not a deleted late-start stamp. |
| P1 | Timely drainage, protection and irrigation | Bounded paid action reduces loss with real input cost. |
| P2 | Prompt tile/pipe repair and replant within window | Recovery is charged once and preserves residual damage. |
| P3 | Pest/perennial care across seasons | Legacy pressure is reduced but history remains visible in pricing. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit weather compounding and seasonal legacy only; production, equipment and sales systems are coupling paths, not the subject of this prompt.
- Do not invent weather values, campaign steps, damage rates, grading or insurance behavior. Seed-derived ids and regime values come from state/catalog.
- Distinguish seeded truth from forecast projection, and a one-time repair record from a cleared hazard.
- Do not count helpers/notices/capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/10-weather-compounding-and-seasonal-legacy/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through relabeling, forecast-as-fact, donation, processing or forced sale.
