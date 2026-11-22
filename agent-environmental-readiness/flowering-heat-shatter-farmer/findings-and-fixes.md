# Findings and fixes — flowering-heat-shatter farmer

Severity-ranked findings from a source-verified audit of the flowering-heat / shatter operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, `scripts/`, the tool registry/fallback schemas, work-order settlement and the simulation tick. The optional fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Calibrated flowering-heat curves are dead code; live heat response is stage-agnostic plus a misaligned kill gate. | 2–4, 6 |
| F-02 | **Critical** | No predicted flowering date, heat-at-anthesis, shatter risk or `deathCause` in observation; alerts absent. | 1–5 |
| F-03 | **Critical** | No fixed seed is profitable and no heat/shatter driver or scenario proves the edge. | 7 |
| F-04 | **High** | `shatterLossFactor` and the 0.5 bu/ac calibrated rule are dead; live loss is a generic, differently-thresholded formula. | 5, 6 |
| F-05 | **High** | `CALIBRATED_EXTREMES` heat-dome/drought bands are data-only; the live fatal threshold (≈36 °C) is rarely reachable. | 1, 4 |
| F-06 | Medium-High | Planting steer is indirect: no `plantingDay` tool argument; anthesis cannot be aimed at a forecast window. | 3 |
| F-07 | Medium | Duplicate heat/shatter curves; `scripts/calibration-report.ts` exercises dead functions, implying false coverage. | 4, 5 |
| F-08 | Info (works) | 1460-tick clock, GDD→`flowering`, real heat-kill settlement, real harvest loss, binding work orders, dual-basis scoring. | all |

---

## F-01 — Critical — calibrated flowering-heat curves are dead code

- **Evidence:** `floweringHeatYieldFactor` (`src/farmbench/engine/timing-curves.ts:457-475`) and `FLOWERING_HEAT_RULES` (`:432-454`) have zero call sites outside their own module (repo-wide grep). `floweringHeatFactor` (`:230-242`) is referenced only by `scripts/calibration-report.ts:82,477`. `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:498-1266`) imports only `frostKillFactor` from `timing-curves.ts` (`:66`); its heat response is the stage-agnostic `heatStressFactor(tMaxC, upperTempC ?? 32)` folded into `thermalQuality` at `:891-898` plus a single catastrophic gate at `:1099-1107` requiring `stage === 'flowering' && tMaxC >= upperTempC + 6 && priorDayThermalQuality < 0.9`. No hot-day counter, no 5–10 %/day grain-set factor. [[lat.md/crops#Planting timing and weather losses]]
- **Effect:** a 35 °C flowering day — the calibrated threshold — applies no stage-specific loss and does not kill the stand (kill needs ≈36 °C for corn/soybean). The documented "heat at anthesis cuts grain set by a stage-specific factor" is not implemented in the running season; only generic continuous heat damage and a rarer binary kill exist.
- **Stage-name trap:** `stageForGdd` (`phenology.ts:211-225`) returns `'flowering'`, while the calibrated function requires `'VT_R1'`/`'R1_R2'`/`'anthesis'`. `waterStressStageFor` (`src/farmbench/engine/yield.ts:151-173`) already maps `'flowering'` → those names for water stress — reuse it rather than inventing a second mapping.
- **Fix:** in `createAgronomySystem`, on `stage === 'flowering'`, translate the stage via a shared calibrated-stage helper, keep a bounded consecutive-hot-day counter on the stand, call `floweringHeatYieldFactor(cropGroup, calibratedStage, localWeather.tMaxC, hotDays)`, and fold the returned multiplier into `thermalQuality` before `advanceFieldCrop` (`agronomy.ts:1136`). Align the kill-gate threshold with `FLOWERING_HEAT_RULES` and hot-day counts so the catastrophic path is a calibrated extreme of the same curve. Add a seeded test asserting lower harvested bushels for a 35 °C flowering event versus control.

## F-02 — Critical — no heat/shatter observation; heat kills are silent

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:172-190`) exposes `gddAccrued` and `crop.stage` but no `gddTarget`, `predictedFloweringDay`, heat outlook at flowering, `grainMoistureEstimatePct`, `shatterRiskPct` or `deathCause`; the builder at `:667-707` copies only those fields. `buildObservation`'s alert assembly (`:885-969`) has ~30 domain alert sources but none for flowering heat, heat kill, drydown or shatter. `deathCause: 'heat'` is written at `agronomy.ts:1116` (and `src/farmbench/engine/crop-zones.ts:497`), declared at `phenology.ts:38`, and read nowhere else. [[lat.md/tools#Observations]]
- **Effect:** the agent sees a hot forecast but cannot align it to anthesis, cannot tell that a stand was heat-killed (only `stage: 'failed'`), and cannot see shatter risk before harvest. Every decision the persona is supposed to make is blind, so the scenario is not agent-playable even where the physics is live.
- **Fix:** extend `FieldObservation` and its builder with `gddTarget`, `gddToFlowering`, `predictedFloweringDay`, `forecastMaxTempCAtFlowering`, `heatRiskPct`, `daysPastMaturity`, `grainMoistureEstimatePct`, `shatterRiskPct` and `deathCause`; add `floweringHeatAlerts()` and `shatterAlerts()` sources to `buildObservation` with `enablingTool` values pointing at `plant_field`, `plant_field replant:true` and `harvest_field`. Surface the same fields through `get_field_status` (`tools/registry/observability.ts:94-96`). [[lat.md/tool-domains#Schema fallbacks]]

## F-03 — Critical — no profitable fixed seed; heat/shatter play cannot move the score

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45` records seeds 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, `profitable: false` on all three, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed-cost/yield calibration is outstanding and no profitability floor is enforced (`scripts/check-reference-year.ts` checks reproducibility only). `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts` and `runner/personas.ts` contain no heat/shatter/flowering entry.
- **Effect:** even a correct anthesis dodge and timely dry harvest cannot turn a fixed-seed year profitable, and there is no published band that rewards the edge. The benchmark cannot distinguish a heat-aware agent from a naive planter.
- **Fix:** after F-01/F-02/F-04 land, add a `flowering_heat_shatter` lifecycle driver/scenario and a fixed-seed counterfactual (early vs late planting × timely vs delayed harvest) asserting lower yield/NAV in the heat and shatter arms. Rebalance fixed household/rent/capital draws or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates. [[lat.md/validity#Calibration and performance]]

## F-04 — High — shatter factor dead; live loss generic and mis-thresholded

- **Evidence:** `shatterLossFactor` (`src/farmbench/engine/timing-curves.ts:478-492`) has no production caller (only `scripts/calibration-report.ts:85,475`). `soybeanShatterBushelsPerAcre` (`src/farmbench/engine/calibrated-weather.ts:414-424`) is re-exported by `src/farmbench/engine/harvest-moisture.ts:7` but never called; `calibratedDrydownRatePctPerDay` and `soybeanEmcMoisturePct` (`:369-411`) likewise have no production caller. The live path uses `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:226-255`) with `DRY_SHATTER_MOISTURE_PCT = 12` (`src/farmbench/engine/crop-completion.ts:97`) and `daysDelayed × 0.3` percentage points (`:250`), versus the calibrated 11 % threshold and 0.5 bu/ac per point below (`calibrated-weather.ts:359-360`). [[lat.md/crop-operations#Valuation and moisture]]
- **Effect:** late dryness *does* reduce harvested bushels (so the mechanic is not purely cosmetic), but through an uncalibrated generic curve; the documented stage-specific shatter rule never reaches a lot, and no pre-harvest risk signal exists (F-02).
- **Fix:** make one canonical shatter path in `crop-completion.ts:801-818`: call `shatterLossFactor` for grains and `soybeanShatterBushelsPerAcre` (converted to a fraction of standing yield) for soybean, align `DRY_SHATTER_MOISTURE_PCT` with `CALIBRATED_DRYDOWN.soybean.shatterThresholdMoisturePct`, and report `shatterLossPct` in harvest result data and observation. Add a seeded test that a delayed dry harvest yields fewer bushels through that function.

## F-05 — High — calibrated extremes are data-only; fatal heat is physically rare

- **Evidence:** `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:232-306`) declares `heat_dome` (`>35 °C for at least 5 July days`, `cornPollinationLossPerDay: [0.05, 0.1]`) and `severe_drought`; `extremeEnabled`, `extremeSeverityMidpoint`, `extremeAnnualProbability` (`:308-340`) are called only by `scripts/calibration-report.ts` and band tests, not by the season. Live temperature is monthly normals (`July tMax = 30 °C`, `src/farmbench/engine/weather.ts:83`) plus a bounded 5-day persistent offset (`:877-900`) and daily ±1 °C noise (`:119-120`), with field/climate deltas (`:613-647,927-940`). Catalog `upper_c` is 30 °C for corn/soybean (`catalog/data/crops/corn.json:6`, `soybean.json:6`), so the kill gate needs ≈36 °C at the 0.5–0.7 GDD flowering window.
- **Effect:** the documented heat dome never applies its pollination band, and the live fatal threshold is rarely reached, so "is it fatal at extreme heat?" is yes in code but effectively unreachable on ordinary fixed seeds. [[lat.md/events-markets#Events]]
- **Fix:** wire heat-dome severity into the stage-specific factor (F-01) or into `createEventSystem` (`src/farmbench/engine/events.ts`), and either lower the kill threshold to the calibrated 35 °C band with the documented hot-day counts or raise summer temperature variability so the calibrated trigger occurs. Add a fixed-seed assertion that at least one flowering heat event crosses the calibrated threshold in a heat scenario pack.

## F-06 — Medium-High — planting steer is indirect; no anthesis target

- **Evidence:** `plant_field`'s fallback keys (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.plant_field`) include `harvest_day` but no `planting_day`/`plantingDay`; `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:63-...`) has no planting-day argument, and settlement hard-codes `plantingDay: completedClock.day` (`src/farmbench/engine/crop-completion.ts:638`). Scheduler binding/queueing (`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`) can move the completion day away from the filing day.
- **Effect:** the agent can only steer anthesis by filing early and hoping; without `predictedFloweringDay` (F-02) or a heat-aware yield curve (F-01) there is no optimisation target. [[lat.md/scheduler#Work orders]]
- **Fix:** add a bounded optional `plantingDay` argument to `plant_field`/`createPlantingWorkOrder`, carry it in `effectData`, use it for `createCropStand(... plantingDay ...)`, register the key in `input-schema-fallbacks.json` and `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`), and echo the predicted flowering date in the work-order result.

## F-07 — Medium — duplicate curves and false coverage from the calibration report

- **Evidence:** three heat paths coexist — legacy `floweringHeatFactor`, calibrated `floweringHeatYieldFactor`, and `yield.ts#heatStressFactor` — and three shatter paths — `shatterLossFactor`, `soybeanShatterBushelsPerAcre`, and `moistureCoupledHarvestLossPct`'s dry penalty. `scripts/calibration-report.ts:82,85,475,477` imports the legacy `floweringHeatFactor`/`shatterLossFactor`, so a report/validation run exercises functions the season never calls; `CALIBRATED_EXTREMES` likewise appears in that report (`:32,972`).
- **Effect:** tests and calibration evidence can pass while the simulated crop is unaffected, which is exactly the "advisory-only helper" failure mode warned about in [[lat.md/agent-readiness]] and [[lat.md/testing-readiness]].
- **Fix:** nominate one canonical heat function and one canonical shatter function, have `scripts/calibration-report.ts` call those same exports, delete or delegate the duplicates, and add a production-call assertion (a small grep-based check or coverage test) that each published loss helper has a caller in `src/farmbench/engine/`.

## F-08 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` (`tools/registry/observability.ts:94-96`), `get_weather_forecast` (`tools/registry/observe.ts:412`, tMax intervals at `weather.ts:296-309`) and `get_climate` (`tools/registry/advanced-systems.ts:1617`) are live, phase-safe reads with adequate fallback keys. [[lat.md/tool-catalog#Observation and memory]]
- `stageForGdd` (`phenology.ts:211-225`) is live and reaches `flowering`; GDD accrual and stage write-back are real (`agronomy.ts:721-730,860,1136-1174`).
- Anthesis heat kill (`agronomy.ts:1099-1123`) mutates stand state and carries a ~2 % yield into harvest (`crop-completion.ts:786-789`); harvest moisture/delay loss is real (`crop-completion.ts:801-818`, `harvest-moisture.ts:226-255`).
- Planting/harvest work orders bind or queue resources and settle via `crop-completion.ts` (`registry-work-order-planting.ts:63-161`; `scheduler/index.ts`); failed stands can be replanted with `replant: true` (`registry-work-order-planting.ts:125-137`, `crop-completion.ts:447-451`).
- Four-phase/365-day clock (1460 ticks), invariant gate, and dual-basis NAV scoring are intact (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `invariants.ts#assertStateInvariants`, `scoring.ts#scoreFarmRun`). [[lat.md/architecture#Run lifecycle]]

## Recommended fix order

1. **F-01, F-04** — make one canonical stage-specific heat curve and one canonical shatter curve actually mutate crop/harvest state; without this there is no mechanic to perceive or profit from.
2. **F-02** — expose predicted flowering, heat risk, shatter risk and `deathCause` through `FieldObservation`/`buildObservation` with enabling tools, so the wired mechanics are agent-visible before the loss is locked in.
3. **F-05, F-06** — align the calibrated extreme thresholds with reachable weather and add an explicit `plantingDay`/anthesis target so the steer can be exercised on a fixed seed.
4. **F-07** — collapse duplicate curves and point the calibration report at the canonical implementations; add production-call guards so dead helpers cannot masquerade as coverage.
5. **F-03** — add a heat/shatter driver plus counterfactual, rebalance fixed economics, enforce a profitability floor, and re-run this audit with a working runtime to replace source-verified conclusions with seed-1 dispatcher evidence.
