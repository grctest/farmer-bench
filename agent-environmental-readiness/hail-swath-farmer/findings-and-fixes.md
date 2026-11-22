# Findings and fixes — hail-swath farmer

Severity-ranked findings from a source-verified audit of the wind-driven, per-field hail-swath loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary (`/home/opencode/bun`, `/workspace/.tools/bun`, after retries); no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Young-stand hail kill is binary on `hailActive`; every field's emergence/vegetative stand dies regardless of swath intensity. | 4, 5, 7 |
| F-02 | **High** | `Math.max(0.35, hailSwathIntensity(...))` floor means out-of-band fields still take damage; "spared" is impossible. | 3, 4, 6 |
| F-03 | **High** | Per-field `hailRiskMultiplier` / `locationM` exposure never sourced or passed; no field exposure state. | 1, 3 |
| F-04 | **Medium-High** | Stage-weighted `yield.ts#hailDamageFactor` is test-only dead code; live path is a flat `0.5*` quality debit. | 4, 6 |
| F-05 | **High** | `weather-field.ts` per-cell swath stack is `@intentional-unwired` and wind-blind; docs claim it applies spatial effects. | 2 |
| F-06 | **Medium-High** | No swath/per-field damage observation or alert; no hail forecast; scouting cannot reveal storm damage. | 1, 3–5 |
| F-07 | **Medium** | Crop-loss claim is policy-level, not field/cause/severity driven; indemnity is state-derived but un-attributable. | 5, 6 |
| F-08 | **Medium** | `regionalIntensity:1` hardcoded; event severity ignored; dead `perpendicular > width` branch. | 2, 3 |
| F-09 | **Critical** | No fixed seed profitable; no hail counterfactual; calibrated `severe_hail` extreme and compound-disaster helpers unwired. | 1, 2, 7 |
| F-10 | Medium | Two divergent swath implementations (live whole-field vs dead per-cell) with different wind semantics. | 2 |
| F-11 | Info (works) | Live swath/damage wiring, wind-aware geometry, quality→harvest→sale settlement, hail kill + replant, insurance shortfall payout, 1460-tick clock, dual-basis scoring, fallback schemas. | all |

---

## F-01 — Critical — young-stand hail kill is binary, not swath-driven

- **Evidence:** `hailActive = isEventActive(state.events, 'hail', context.completedClock.ticks)` (`src/farmbench/engine/agronomy.ts:784-788`). Kill branch: `else if (hailActive && (stage === 'emergence' || stage === 'vegetative')) { failedStand = true; killCause = 'hail'; }` (`agronomy.ts:1064-1071`), executed inside the per-field `state.fields.map` (`:541`). There is no swath-intensity term. Result: `stage:'failed', deathCause:'hail'` for **all** young stands on **all** fields (`agronomy.ts:1109-1123`; cause field in `phenology.ts:37-38`). [[lat.md/crops#Yield and harvest]]
- **Effect:** the persona's premise — some fields under the swath are destroyed, others survive — fails at the stand-survival layer. Severity cannot drive a selective replant decision.
- **Fix:** gate the kill on a per-field threshold from the same swath score used for quality, e.g. compute `const swath01 = hailSwathIntensity({ seed, day, fieldId, windDirectionDeg, locationM })` once per field and require `swath01 >= HAIL_KILL_THRESHOLD` (calibrated, published) in the `emergence`/`vegetative` branch. Keep `deathCause:'hail'` and the `failed` stage. Add a seeded test with two fields at known coordinates under one hail event asserting only the in-band field fails.

## F-02 — High — 0.35 floor erases "outside the swath"

- **Evidence:** `hailSwathIntensity` returns `0` outside the band (`src/farmbench/engine/weather.ts:770`), but the agronomy caller wraps it in `swathIntensity: Math.max(0.35, hailSwathIntensity({...}))` (`agronomy.ts:1007-1008`). The quality term is `1 - 0.5 * hailDamageForField({ regionalIntensity:1, swathIntensity: <floored> })` (`:1002-1004`), so the minimum haircut is `1 - 0.5*0.35 = 0.825` (17.5% quality loss) on every field.
- **Effect:** no field is spared on an active hail day; swath placement only scales a farm-wide debit, which the agent cannot even see (F-06).
- **Fix:** remove the floor or replace it with a calibrated minimum applied only when `swathIntensity > 0`; let out-of-band fields return exactly `0` so `hailDamageForField` yields `0` and the quality multiplier is `1`. Regression-test two fields with a seed/day where one is out of band.

## F-03 — High — per-field exposure multiplier never wired

- **Evidence:** `FieldWeatherProfile.hailRiskMultiplier?: number` and `locationM?: FieldLocation` are declared (`weather.ts:330-341`), but `fieldWeather` only adjusts tMin/tMax/precip and returns `...weather` (`:348-394`). Agronomy calls `fieldWeather(weather, seed, field.id, day)` with no profile (`agronomy.ts:551-556`) and calls `hailDamageForField` without `hailRiskMultiplier` (`:1005-1016`), so the default `1` applies (`weather.ts:788`). No field seam field carries exposure. [[lat.md/state-seams#Field and records]]
- **Effect:** the "exposure multiplier" in the persona's brief does not exist in the live path; the only per-field variation is the id-hash centroid.
- **Fix:** add optional `hailExposureMultiplier` to `FieldState` (neutral default 1 so standard hashes stay identical, [[lat.md/architecture#Rulesets and comparability]]); build a `FieldWeatherProfile` in `agronomy.ts:551-556` carrying it plus `locationM`; pass `hailRiskMultiplier` to `hailDamageForField` at `:1005-1016`. Validate the seam in `assertStateInvariants` ([[lat.md/invariants]]).

## F-04 — Medium-High — stage-weighted hail damage factor is dead code

- **Evidence:** `hailDamageFactor` (`src/farmbench/engine/yield.ts:313-332`) with stage weights (`planted:0.3, emergence:0.85, vegetative:0.7, flowering:0.6, grain_fill:0.45, mature:0.25`) is advertised in [[lat.md/crops#Yield and harvest]] as a live 0–1 multiplier. Caller trace: zero production callers; only `tests/unit/engine/agronomy-environment-depth.test.ts:83,168-169,316-317,628`. The live hail term in `agronomy.ts:1002-1017` uses a flat `0.5 *` coefficient and never reads `stand.stage`.
- **Effect:** mature and vegetative fields take the same quality haircut; the "young tissue vs grain" contrast exists only in the binary kill, not in graded damage.
- **Fix:** call `hailDamageFactor({ intensity: swath01, stage: field.cropStand?.stage })` in `agronomy.ts:1002-1017`, scaling to the intended maximum debit, and remove the flat `0.5*`. If a single curve is chosen instead, delete the dead helper and correct [[lat.md/crops#Yield and harvest]] so docs match code.

## F-05 — High — per-cell swath stack is unwired and wind-blind

- **Evidence:** `src/farmbench/engine/spatial/weather-field.ts:11-14` states `@intentional-unwired: ... not yet consumed by any tick or tool`. `hailSwathForDay` (`:65-89`), `cellDelta` (`:97-134`), and `cellWeatherInputs` (`:141-156`) have no production callers; only `tests/unit/engine/grid-tick-wiring.test.ts:60,462,756`. `hailSwathForDay(seed, fieldId, day, hailProbability)` takes no wind parameter; `cellDelta` uses `windU` only for spray-drift exposure (`:128-132`). [[lat.md/weather#Field weather]] nonetheless says these functions "apply spatial effects."
- **Effect:** the documented sub-field hail mask is inert; wiring it later would change which cells are hit without any wind coupling.
- **Fix:** either wire the per-cell functions into the realism grid tick and extend `hailSwathForDay` with `windDirectionDeg`, or delete the module and fix [[lat.md/weather#Field weather]]. Add a seeded test that per-cell hail intensity differs across a swath and moves grid quality only when wiring is intentional.

## F-06 — Medium-High — no swath/damage observation or storm scouting

- **Evidence:** `FieldObservation` (`observe.ts:172-190`) has no hail/swath/wind/exposure fields; `buildObservation` alert assembly (`observe.ts:936-969`) has no hail source; active events surface only as a generic `event` alert with `event.name` (`:881-892`). `get_field_status` (`tools/registry/observability.ts:91-100`), `get_fields` (`observe.ts:278`), `get_weather_forecast` (`:409-479`), and `get_climate` (`advanced-systems.ts:1617-1624`) expose no hail threat. `scoutingTruth` (`scouting.ts:52-123`) has no hail finding and `scout_field_visit` has no `hail`/`storm` focus (`info-economy.ts:522`). [[lat.md/tools#Observations]], [[lat.md/precision-agronomy#Scouting]]
- **Effect:** the agent cannot perceive the edge, decide where to scout, or justify a claim before harvest.
- **Fix:** add `locationM`, `windDirectionDeg`, `swathExposure01`, `hailDamagePct` to `FieldObservation`; add a `hail` alert source in `buildObservation` with `enablingTool:'scout_field'` / `plant_field replant:true`; extend `get_weather_forecast` with wind and hail-risk intervals; add a `storm` scouting focus with a noisy hail finding derived from persisted damage (F-04). Keep hidden truth unpublished ([[lat.md/providers#Fidelity and perturbation]]).

## F-07 — Medium — insurance claim not field/cause/severity driven

- **Evidence:** `report_crop_loss` (`tools/registry/insurance.ts:149-243`) accepts `policyId`, `lossDay`, `reportedDay`, `documentsComplete` only; no `fieldId`, `cause`, or measured severity. `InsurancePolicy.fields` is a set (`insurance-engine.ts:43`), and payout is a policy-wide shortfall: `indemnityCents(actualYield, ...)` (`:163-170`), `insuranceSettlementNight` (`finance/insurance-night.ts:86-180`). Hail is listed in `PREVENTED_PLANTING_EVENT_IDS` (`:28-36`) but is not a conditioned crop-loss cause. [[lat.md/information-programs#Information, programs, and insurance#Insurance]]
- **Effect:** a hail-attributed, field-specific claim is impossible; severity cannot size or justify the filing even though indemnity does respond to hail-reduced yield.
- **Fix:** add optional `fieldId`, `cause:'hail'`, and state-derived `severity` to the handler and the claim record on `InsurancePolicy`; bind the 72-hour notice to the fired hail event id; keep the amount state-derived so caller trust is not reintroduced.

## F-08 — Medium — hardcoded regional intensity and dead geometry branch

- **Evidence:** `regionalIntensity: 1` (`agronomy.ts:1006`) ignores `EventState.severity` (`'medium'` for hail in `events.json`). `hailSwathIntensity` has an unreachable second guard `if (perpendicular > width) return 0;` after the `width/2` guard (`weather.ts:770-771`).
- **Effect:** every hail event is a max-intensity regional storm; the geometry contract looks unfinished and cannot express partial storms.
- **Fix:** map severity → regional intensity from the event (calibrated band), remove the dead branch, and add a test that two severities produce different damage under the same swath.

## F-09 — Critical — unprofitable reference year, no hail counterfactual, unwired calibrated extremes

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] say fixed cost/yield calibration is outstanding and `scripts/check-reference-year.ts` enforces no profitability floor. No hail scenario in `lifecycle-drivers.ts#LIFECYCLE_DRIVERS` or `scenario-library.ts#SCENARIO_FAMILIES` ([[lat.md/runner-scripts#Stress packs and scenario families]]). `CALIBRATED_EXTREMES`/`severe_hail` (`calibrated-weather.ts:232,272-276`) and `extremeEnabled` (`:320`) have no callers; `compoundDisasterSchedule`/`activeCompoundDisasters` (`weather.ts:1067,1100`) have no callers in `src/` or `tests/`. Hail event annual probability is only 0.08, and seed-1 firing was not runtime-confirmed (EIO).
- **Effect:** no evidence that playing the swath moves NAV, and the headline year loses ~$50k regardless.
- **Fix:** after F-01–F-07, publish a seed-1 hail-vs-shifted-swath counterfactual asserting field-level yield and terminal NAV differences; rebalance fixed obligations/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]); wire or retire the calibrated extreme/compound-disaster helpers; add a `hail_swath_response` scenario band.

## F-10 — Medium — two divergent swath implementations

- **Evidence:** live `weather.ts#hailSwathIntensity` (`:740-778`) is wind-aware and whole-field; dead `weather-field.ts#hailSwathForDay` (`:65-89`) is per-cell and wind-blind, using the same provisional `HAIL_SWATH_HALFWIDTH_*`/`HAIL_SWATH_PEAK_*` constants (`:25-31`). Constants appear in both modules with no single source of truth; [[lat.md/weather#Field weather]] links both as if live.
- **Effect:** any future wiring of the realism path silently changes hail geometry and could break comparability ([[lat.md/architecture#Rulesets and comparability]]).
- **Fix:** consolidate to one geometry function with explicit wind input and a single calibrated constant source; have the whole-field path derive from the per-cell rollup (or vice versa), and keep standard-rule hashes unchanged when realism is absent.

## F-11 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` / `get_weather_forecast` / `get_climate` registration and fallback schemas (`observability.ts:91-100`; `observe.ts:278,409-479`; `advanced-systems.ts:1617-1624`; `input-schema-fallbacks.json`). [[lat.md/tool-catalog#Observation and memory]]
- Live hail wiring: `hailSwathIntensity` + `hailDamageForField` imported and called in `createAgronomySystem` (`agronomy.ts:80-81,1002-1017`); swath rotates with the day's real `windDirectionDeg` (`:1013`); per-field centroid from `fieldLocationFromId` (`weather.ts:720-732`).
- Real settlement: `physicalQuality` → `advanceFieldCrop` → `cumulativeQuality` (`agronomy.ts:1136-1152`) → `biologicalYield` (`crop-completion.ts:786-788`) → settled-value sale (`market-sale-paths.ts#qualityAdjustedPriceCents`).
- Hail kill sets a durable `deathCause:'hail'` (`agronomy.ts:1064-1071,1109-1123`; `phenology.ts:37-38`) and replant of a failed stand with `replant:true` is accepted (`crop-completion.ts:447-451`).
- Insurance indemnity is state-derived from harvested yield vs APH × coverage (`insurance-engine.ts:163-170`; `finance/insurance-night.ts:86-180`) rather than caller-supplied.
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), events-before-agronomy tick order (`tick.ts:18-34`), dual-basis scoring (`scoring.ts#scoreFarmRun`), and standard/realism separation ([[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — make the hail kill and quality debit field-selective (remove the blanket kill and the 0.35 floor); without this, swath position cannot matter.
2. **F-03, F-08** — source a per-field exposure multiplier from state and derive regional intensity from event severity so "per-field multiplier" is real.
3. **F-05, F-10** — consolidate the two swath implementations and wire or delete the unwired per-cell stack; keep standard hashes stable.
4. **F-04** — route the stage-weighted `hailDamageFactor` through the live path (or retire it and fix docs).
5. **F-06, F-07** — expose swath/exposure/damage through observation, scouting, forecast, and a field-attributed crop-loss claim so the agent can perceive and act on severity.
6. **F-09** — balance economics, enforce a profitability floor, wire/retire calibrated extremes, and publish a hail-swath counterfactual and driver band; verify with seeded probes once the EIO environment permits.
