# Findings and fixes — summer heat-spike farmer

**Verdict: WORKING END-TO-END WITH OBSERVABILITY AND CALIBRATION GAPS.** The prior "notice-only" suspicion is resolved: the seeded uplift reaches realised temperature, flowering yield, livestock intake, worker injury and NAV. The remaining defects concern *seeing the spike before it lands*, constant duplication, uncalibrated worker heat, a missing alert, and the absence of a paired spike/no-spike counterfactual. All findings are **source-verified** against the current tree; no tests were run and no fixed-seed dispatcher probe was re-probed (operator constraint), so no runtime number in this report is freshly measured.

Severity counts: **High 1 · Medium 6 · Low 4**.

---

## Resolved since prior audit

The matching prior report (`findings-and-fixes.md`, read here only as a historical lead) concluded the central notice-only suspicion was resolved. Current source confirms that verdict and confirms the prior caveats remain:

| Prior finding | Current status (source evidence) |
|---|---|
| Central "spike probability only publishes a notice" suspicion | **Resolved.** `src/farmbench/engine/weather.ts#heatSpikeUpliftC:1374–1385` is a seeded draw consumed by both regime appliers (`:1435`, `:1974`); `resolveWeatherForDay:2070–2085` runs exactly one, so the uplift reaches realised `tMaxC` (+5…+9 °C) and `tMinC` (+40%) exactly once. It reaches flowering heat via `agronomy.ts:1904 → crop-kill-gates.ts#evaluateCropKillGates → timing-curves.ts#floweringHeatYieldFactor`, livestock via `livestock.ts:426–431 → livestock-tick.ts#thermalReserveForHerd` and `heatIntakeFactor`, workers via `labor-system.ts:816–825 → heatInjuryFactor → rollInjury`, and value via `scoring.ts#computeNav/#environmentalQualityBreakdown`. Band published as `observe-views.ts#spikeProbabilityBand:2336–2344`. |
| F1 published band duplicates engine constants | **Still present** → M2 below. |
| F2 spike probability regime-blind | **Still present** → M1. |
| F3 `heatInjuryFactor` uncapped/humidity-blind | **Still present** → M3. |
| F4 no `heat_safety` alert | **Still present** → M4. |
| F5 no paired spike/no-spike lens | **Still present** → M6. |
| F6 no run-config toggle | **Still present** → L1. |
| F7 regional uplift ignores field microclimate | **Still present** → L2. |

New this audit: H1 (forecast/enabling-tool blindness), M5 (placeholder-seed herd alerts), L3 (doc drift on `HEAT_DOME_REQUIRED_HOT_DAYS`), L4 (spike does not feed ET/soil water).

---

## High

### H1 — The advertised forecast tool cannot see the spike it warns about
- **Where:** `src/farmbench/engine/weather.ts#forecastWeather:604–656` (truth selected at `:648` = `dailyWeather(seed, targetDay)`); `src/farmbench/tools/registry/observe.ts#get_weather_forecast:497–560` (calls `#forecastWeatherWithConfidence` at `:555` with no field/catalog); `src/farmbench/engine/observe-views.ts:1077, 2343` (`spikeProbabilityBand.enablingTool = 'get_weather_forecast'`).
- **Why:** `dailyWeather` returns the baseline seasonal draw; `applyClimateRegime`/`applyClimateRegimeState` (and therefore `heatSpikeUpliftC` and the +4 °C heat-regime shift) are never applied. A 1–7 day forecast cannot anticipate a spike, yet the band tells the agent to use that tool. `forecastWeather` *would* include the spike if a `fieldId` or `climateCatalog` were supplied (`weather.ts:636–656`, `weatherForField:991–1017`), but no public forecast caller supplies them. This breaks the "before the hot day" half of the orientation stage.
- **Fix:** in `forecastWeather`, resolve truth through `weatherForStateRead`/`weatherForRunDay` with `seed`, `climate`, `yearIndex`, and for settlement-facing reads `events`/`tick`; pass `state.climate`, `state.clock.yearIndex` and the run seed from `get_weather_forecast:555`. If day-level predictability must stay deliberately hidden, instead change `enablingTool` at `observe-views.ts:1077, 2343` to the observation/climate read and state in `basis` that only the band — not the day — is disclosed.
- **Evidence:** source-verified; runtime not re-probed.

## Medium

### M1 — Spike probability is regime-blind
- **Where:** `src/farmbench/engine/weather.ts#heatSpikeUpliftC:1374–1385` uses constant `HEAT_SPIKE_PROBABILITY = 0.05` (`:263`), independent of `climateRegimeForYear:1025–1079` and `state.climate.regime.kind`.
- **Why:** a catalog `heat` regime (8% of the annual draw, `lat.md/weather.md#Climate regimes`) or drought should raise spike odds; today every summer day has the same 5% chance.
- **Fix:** pass the resolved regime into `heatSpikeUpliftC` from `resolveWeatherForDay:2061–2085` and scale the Bernoulli p by published regime factors (e.g. `HEAT_REGIME_SPIKE_FACTOR`, `DROUGHT_REGIME_SPIKE_FACTOR`); publish the factor through `observe-views.ts#spikeProbabilityBand`.
- **Evidence:** source-verified.

### M2 — Published band duplicates engine constants, omits the tMin share, and misstates its basis
- **Where:** `src/farmbench/engine/observe-views.ts#HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT / MIN_UPLIFT_C / MAX_UPLIFT_C:677–679` vs `src/farmbench/engine/weather.ts#HEAT_SPIKE_PROBABILITY / MIN_UPLIFT_C / MAX_UPLIFT_C:263–267`. `basis` strings at `observe-views.ts:1075–1077, 2341–2343` say the draw lives in `weather.ts#dailyWeather`.
- **Why:** literal copies can drift from the engine; the draw actually lives in `heatSpikeUpliftC`. The band discloses only the tMax uplift, while the engine also adds `heatSpikeC * 0.4` to tMin (`weather.ts:1437, 1975`) — an agent cannot quantify the full thermal load.
- **Fix:** import the three engine constants into `observe-views.ts` and derive `probabilityPct / minUpliftC / maxUpliftC`; add `minUpliftShare: 0.4`; correct `basis` to `weather.ts#heatSpikeUpliftC` and label `activeMonths: [6,7,8]` as calendar June–August (not "crop-year months" ambiguously).
- **Evidence:** source-verified.

### M3 — `heatInjuryFactor` is uncapped and humidity-blind
- **Where:** `src/farmbench/engine/safety-system.ts#heatInjuryFactor:73–75`; used by `src/farmbench/engine/labor-system.ts:824–825` and `#workerStrainExposure:41–67`.
- **Why:** multiplier is `1 + max(0, tMaxC-32)*0.08` with no ceiling (40 °C → 1.64×, 50 °C → 2.44×) and no `relativeHumidityPct`, though the same weather read carries humidity and `src/farmbench/engine/livestock-depth.ts#heatStressIndex:277` already combines heat and RH.
- **Fix:** cap at a published `HEAT_INJURY_MAX_MULTIPLIER_DELTA` and add a THI/humidity term from `weatherForStateRead(...).relativeHumidityPct` at `labor-system.ts:816–825`; share one helper with the livestock heat index so both domains agree.
- **Evidence:** source-verified.

### M4 — No `heat_safety` alert is emitted
- **Where:** only reference is a dead branch in `src/farmbench/engine/observe-alerts.ts:4631` (`if (id.includes('ppe') || id.includes('heat_safety')) return 'buy_ppe'`). No emitter and no registered `heat_safety` code.
- **Why:** on a spike day the agent is not proactively told to rest hands, buy PPE, fill water or provide shade before the Night injury roll; it only sees `heatFactor` if it calls `get_safety_status` (`tools/registry/observe.ts:1462–1480`).
- **Fix:** emit a bounded alert in the worker/herd alert sweep of `observe-alerts.ts` (near `:3102–3128`) when `weatherForRunDay({seed, climate: state.climate, ...}).tMaxC >= HEAT_STRESS_TEMP_C`, with `enablingTool` in `{buy_ppe, manage_workforce action:certify, manage_livestock action:microclimate, manage_water_ops, rest_until_fit}`; register the code in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`/`#DOMAIN_REJECTION_CODES`.
- **Evidence:** source-verified (no emitter found).

### M5 — Two livestock heat-window alerts forecast placeholder-seed, pre-spike weather
- **Where:** `src/farmbench/engine/observe-alerts.ts:1728–1733` (layer) and `:1757–1762` (feedlot) call `forecastWeatherWithConfidence('farmbench', …)` with no climate state; contrast the broiler alert at `:3108–3114` which uses `weatherForRunDay({seed, climate: state.climate, …})`.
- **Why:** the layer/feedlot bands cannot anticipate this run's spike and may fire on unrelated weather; the enabling strings at `:1744, 1774` say "shelter" but not the `action:microclimate` lever that actually persists ventilation.
- **Fix:** use the run seed (or `systemSeed(state)`) plus `climate`/`yearIndex`, preferably the same `weatherForRunDay` seam as `:3108`; put `action:microclimate` in the enabling strings.
- **Evidence:** source-verified.

### M6 — No paired spike/no-spike counterfactual lens
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES:1613–1624`, `#V6_PERSONA_LENSES:1670`; heat-named lanes at `:843–850, 906–909, 1125, 1836–1841`.
- **Why:** every heat lane is an opening-state proxy (`cropLens` yield 160 vs 40, `herdLens` HEALTHY vs WEAK, `lotLens` value, `paired-heat-farmer` `cropTransform(choose(160,40))`). None toggles the weather draw, so the committed 120-lens artifact (seed 3) does not evidence the seeded spike.
- **Fix:** add a same-seed pair driven by the new `heatSpikeDisabled` flag (L1), `metric: 'nav'`, planting a summer crop and stocking a heat-exposed herd; regenerate `docs/reference/scripted-year-baseline.json` through `scripts/check-reference-year.ts` and assert a strictly positive/negative paired delta with the arm roles disclosed.
- **Evidence:** source-verified (registry) + doc evidence (`lat.md/scoring.md#NAV and counterfactual evidence`).

## Low

### L1 — No run-config toggle for the spike
- **Where:** `src/farmbench/engine/run-config.ts` (grep: no `heatSpike*` key); `weather.ts#heatSpikeUpliftC(seed, day)` takes no disable parameter.
- **Why:** a clean same-seed spike/no-spike comparison is impossible; a different seed changes regime, markets, pests and events too.
- **Fix:** add opt-in `heatSpikeDisabled?: boolean` to `#RunConfigSelection`/`#resolveRunConfig`, apply via `#applyRunConfigToState`, thread into `heatSpikeUpliftC`, default off so golden hashes are unchanged, and record it in `runConfigIdentity`.
- **Evidence:** source-verified.

### L2 — Regional uplift ignores field microclimate
- **Where:** `src/farmbench/engine/weather.ts#applyClimateRegime:1388–1455` and `#applyClimateRegimeState:1954–1994` add one regional spike; `weatherForField:991–1017` applies frost/hail/drydown/centroid but no heat-exposure factor.
- **Why:** two fields kilometres apart receive identical spike tMax; defensible for a dome but undocumented.
- **Fix:** state the regional assumption on `observe-views.ts#spikeProbabilityBand.basis`, or add a bounded field `heatExposureFactor` in `weatherForField` before `evaluateCropKillGates` receives `tMaxC`.
- **Evidence:** source-verified.

### L3 — Doc drift on `HEAT_DOME_REQUIRED_HOT_DAYS`
- **Where:** `lat.md/weather.md:13` says "(1 day)"; `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS:534` is `5`, and `observe-views.ts:2334` publishes `5` to the agent (internally consistent).
- **Why:** stale design doc; heat dome is out of this lens's scope, hence Low.
- **Fix:** update the doc line to 5 (doc-only; this audit did not modify docs).
- **Evidence:** source + doc verified.

### L4 — Spike uplift does not feed ET / soil water
- **Where:** `weather.ts#applyClimateRegime:1435–1443` and `#applyClimateRegimeState:1974–1982` add tMax/tMin but leave `et0Mm` unchanged; contrast the heat-dome path at `:2109–2115` which adds `meanDeltaC / 5` to `et0Mm`.
- **Why:** on a spike day air is hotter but ET demand and soil-water stress are not, so the water-stress channel cannot compound flowering heat loss (`agronomy.ts:1946–1954` reads `localWeather.et0Mm`).
- **Fix:** mirror the dome path in both appliers: add `((heatSpikeC + heatSpikeC*0.4)/2)/5` to `et0Mm` before rounding.
- **Evidence:** source-verified.

---

## Verified working (no change recommended)

- `heatSpikeUpliftC` is a single seeded draw, June–August, applied once by exactly one regime applier on the live read path (`weather.ts:1374–1385, 2052–2085`).
- Uplift magnitudes are as published: +5…+9 °C on tMax, 40% of that on tMin (`weather.ts:263–267, 1435–1437, 1974–1976`); RH recomputed from uplifted temperatures when a seed is present.
- Crop reach: `agronomy.ts:1904` → `crop-kill-gates.ts#evaluateCropKillGates:162–171` → `timing-curves.ts#floweringHeatYieldFactor:678–696`; `floweringHotDays` persists across nights (`agronomy.ts:1920, 1973`); the factor multiplies `thermalQuality` (`:2020–2032`) and thus cumulative quality, harvest grade and growing-crop NAV (`scoring.ts:1490`).
- Animal reach: `livestock.ts:426–431` → `livestock-tick.ts#thermalReserveForHerd:212–259` and `heatIntakeFactor` (`:867–873`); mitigation `manage_livestock action:microclimate` (`registry-livestock-husbandry.ts:1183–1212`) persists `airflowHours`, which lifts intake by up to +0.12 (`livestock-ration.ts:981–983`).
- Worker reach: `labor-system.ts:816–825` → `heatInjuryFactor` → `rollInjury:286–288` → real injury/comp claim (`:838–849`); PPE/certification/rest mitigations are registered tools.
- NAV: `scoring.ts#computeNav:1032`, `#environmentalQualityBreakdown:569`, herd bucket at `:677`, growing bucket at `:1490`, both bases via `#scoreFarmRun:1291`.
- Named heat dome is correctly separated: `events.ts#HEAT_DOME_REQUIRED_HOT_DAYS:534`, `#heatDomeTriggerBand:546–558`, `#activeHazardCount:1397`, and `weather.ts#activeHeatDomeUpliftC:2014` apply once after the regime; `crop-kill-gates.ts:172–187` uses the crop's own hot-day minimum for `domeLossPerDay`.
