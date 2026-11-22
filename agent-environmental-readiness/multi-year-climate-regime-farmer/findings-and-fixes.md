# Findings and fixes — multi-year-climate-regime farmer

Severity-ranked findings from a source-verified audit of the catalog-backed climate-regime operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, along with dispatcher registration, state seams, invariants, the climate tick, and the published reference year. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on most `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | A scored 365-day year never activates a regime: `advanceClimateState` keeps year 0 neutral and the horizon is one crop year, so the persona's edge is inert. | 1, 3, 4, 6, 7 |
| F-02 | **Critical** | `catalogSystemOptions` withholds `climateCatalog` from `standard` runs; regimes are chosen from a hard-coded code table, not `loadClimateCatalog`. | 2, 5, 7 |
| F-03 | **High** | Whiplash suppression and wet/dry persistence are dead code: `coherentRegimeSequence`, `isWhiplashSequence`, `WET_DRY_MARKOV`, `wetProbability`, `gammaPrecipMm` have no production callers; `climateRegimeSequence` is an unwired independent-draw loop. | 2, 3, 4, 7 |
| F-04 | **High** | Shipped climate catalog is incomplete/uncalibrated: no `cool`/`variable`, probabilities sum to 0.80, all `estimate`/`low`, no sum/coverage validation. | 2 |
| F-05 | **Medium-High** | Divergent duplicate weather-application paths (et0/solar dropped in the live one) and `growingSeasonShiftDays` stored but never applied; duplicate `advanceClimateState` call in agronomy. | 3, 4, 6 |
| F-06 | **Medium-High** | No regime/outlook in `buildObservation`, no climate-aware planning tool, `get_climate` absent from fallback schema, `weatherYear` regime-blind. | 1, 5, 6 |
| F-07 | Medium | `get_climate` returns `regime: null` all scored-year with no enabling tool, alert, or planning guidance; tool/schema/catalog physics can diverge. | 1, 5 |
| F-08 | **Critical** | No fixed seed is profitable (−$49k…−$56k) and no regime-aware plan can move NAV; no climate counterfactual or profitability floor. | 7 |
| F-09 | Info (works) | Climate tick wired and ordered, state seam + invariants, `get_climate` registered/read-only with catalog definition, regime reaches agronomy weather, persistence/history writeback, multi-year driver loop, catalog loader/schema. | all |

---

## F-01 — Critical — a scored year never activates a regime

- **Evidence:** `advanceClimateState` returns the input unchanged when `clock.yearIndex === 0 && active === undefined` (`src/farmbench/engine/weather.ts#advanceClimateState:568`); `createClimateSystem` calls it with `state.clock` (`:590-607`). `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR` (`src/farmbench/season/manager.ts:8`; `calendar.ts#DAYS_PER_CROP_YEAR:4`) makes the scored run one crop year, and `advancePhase` increments `yearIndex` only on the night roll off day 365 (`src/farmbench/engine/clock.ts:125-130`) — after which no day is simulated. The fallback in `weatherForRunDay` calls `climateRegimeForYear(seed, 0)` (`weather.ts:964-968`), which is `'neutral'` by `:410`. `docs/reference/scripted-year-baseline.json` records `years: 1`.
- **Effect:** `get_climate` answers `regime: null` for the whole planning season; `history` is empty; no daily temperature or precipitation in any published result reflects a regime. The catalog-backed tech tree is cosmetic for the scored year. [[lat.md/weather#Climate regimes]]
- **Fix:** either (a) add a dedicated climate scenario that keeps the multi-year horizon scored (`years: 3+`, regime active from year 0 via `advanceClimateState`), or (b) if the single-year default must stay neutral for replay goldens, seed the opening `climate` state for climate-scenario runs and publish a separate reference artifact. Add an assertion that at least one regime is active on the median scored day of a climate scenario.

## F-02 — Critical — standard runs bypass the climate catalog

- **Evidence:** `catalogSystemOptions` (`src/farmbench/engine/systems.ts:63-85`) returns `{}` unless `rulesetId === 'realism_v1'`; `endPhase` passes that to `createStandardSystems` (`src/farmbench/engine/facade.ts:240-256`), which constructs `createClimateSystem(options.climateCatalog)` (`systems.ts:144`). With no catalog, `climateRegimeStateForYear` (`weather.ts:496-547`) takes `definition === undefined` and reads the literal `CLIMATE_REGIME_SHAPE` table (`weather.ts:445-494`). `loadClimateCatalog` (`src/farmbench/catalog/climate.ts:9-12`) is therefore not on the live path for leaderboard-default runs ([[lat.md/architecture#Rulesets and comparability]], `README.md:13-14`).
- **Effect:** the agent's "read the catalog-backed regime" premise is false in `standard`: selection weights, duration bands and multipliers come from code, and the catalog definition shown by `get_climate` (`advanced-systems.ts:1629-1631`) can drift away from applied physics. [[lat.md/catalog-domains#Registers and realism data]]
- **Fix:** include `climateCatalog` in `catalogSystemOptions` for `standard` (bump the comparability/scoring policy hash, since regime probabilities become scored physics), pass it through `weatherForRunDay`'s fallback call (`weather.ts:967`), and add a test that standard-run regime multipliers equal `regimes.json` values.

## F-03 — High — whiplash suppression and wet/dry persistence are dead code

- **Evidence:** `isWhiplashSequence` (`src/farmbench/engine/calibrated-weather.ts:68-82`), `coherentRegimeSequence` (`:85-95`), `WET_DRY_MARKOV` (`:112-121`), `wetProbability` (`:124-134`) and `gammaPrecipMm`/`PRECIPITATION_GAMMA` (`:143-172`) have no production callers: the only imports are `tests/unit/engine/calibrated-weather.test.ts:10,25,61,69,73-75`. `src/farmbench/engine/weather.ts:9-13` re-exports `WET_DRY_MARKOV` and `PRECIPITATION_GAMMA` but nothing consumes them. `climateRegimeSequence` (`weather.ts:430-443`) loops `climateRegimeForYear` independently per year with no coherence and has no production caller; `advanceClimateState` draws the successor regime with a fresh independent draw (`:569`).
- **Effect:** a wet regime can be followed immediately by drought (wet→dry→wet), the exact whiplash the persona is supposed to suppress. "Persistence" is only a duration stamp; rainfall remains i.i.d. monthly-normal × intensity (`weather.ts:103-148,126`). [[lat.md/weather#Daily weather]]
- **Fix:** call `coherentRegimeSequence` from `climateRegimeSequence`/`advanceClimateState` so the successor cannot form a whiplash; drive wet-day occurrence from `wetProbability(meteorologicalSeasonForMonth(month), previousDayWet)` and amounts from `gammaPrecipMm` inside `dailyWeather`, preserving RNG stream isolation ([[lat.md/simulation#Determinism]]). Add a 3-year seeded test asserting zero whiplash transitions and a non-empty `get_climate().history`.

## F-04 — High — incomplete and uncalibrated climate catalog

- **Evidence:** `src/farmbench/catalog/data/climate/regimes.json` lists only neutral/0.50, drought/0.12, wet/0.10, heat/0.08 (sum **0.80**), all `provenance: {source:"estimate", confidence:"low"}`. `ClimateRegimeKindSchema` (`src/farmbench/catalog/schemas.ts:1051-1058`) and `ClimateRegimeState.kind` (`advanced-systems-state.ts:238`) allow `cool` and `variable`, which are absent. `parseClimateCatalog` (`catalog/climate.ts:15-35`) validates only ids and `min_years`/`max_years` order. The 20% probability remainder silently falls through to neutral at `weather.ts:420`.
- **Effect:** cool regimes can never be drawn even though the persona expects them; neutral is effectively 0.70; `catalog check` passes the gap. [[lat.md/catalog-domains#Schema and validation]]
- **Fix:** add `cool` and `variable` entries with sourced multipliers/provenance, require `|sum(annual_probability) − 1| < ε` and full kind coverage in `parseClimateCatalog` (`catalog/climate.ts:15-35`), and surface `provenance.confidence` through `get_climate` so an agent can discount provisional regimes.

## F-05 — Medium-High — divergent application paths and unused season shift

- **Evidence:** `applyClimateRegime` (`weather.ts:609-655`) adjusts et0Mm per regime (`:622,628,634,640`), but the live `applyClimateRegimeState` (`:923-947`) adjusts only tMin/tMax/precip. `growingSeasonShiftDays` is defined at `weather.ts:454,463,470,477,484,491`, read from catalog at `:514`, persisted at `:545`, accepted as an input key at `:928`, and declared at `advanced-systems-state.ts:247` — never read by any physics function. Agronomy re-calls `advanceClimateState` (`agronomy.ts:508-512`) with `context.completedClock` and no catalog while the climate tick used `state.clock` and the catalog (`weather.ts:596`), a second resolution seam.
- **Effect:** two different weather physics depending on which fold runs; the persona's "shift the season baseline" mechanic has no effect; the agronomy copy can resolve a boundary regime one tick differently. [[lat.md/engine-support#Effects and commands]]
- **Fix:** unify into one severity-aware application that also applies et0/solar/wind; implement `growingSeasonShiftDays` in `phenology.ts#gddForDay`/`timing-curves.ts#plantingDateYieldFactor` and echo the shifted window in `get_field_status`; delete the redundant agronomy `advanceClimateState` call and read settled `state.climate`.

## F-06 — Medium-High — climate-blind observation, planning, schema and public helper

- **Evidence:** grep of `src/farmbench/engine/observe.ts` for `climate|regime|outlook` matches only the greenhouse import at `:117`; `FieldObservation` (`:172-187`) has no regime field. No planning tool reads `state.climate` (callers: `weather.ts:596-602`, `agronomy.ts:508-517,1241-1243`, `bees.ts:616`, `livestock.ts:336`, `livestock-tick.ts:362`, `scouting.ts:104`). `input-schema-fallbacks.json#tools` has no `get_climate` key (parsed) though it has `get_weather_forecast`. `weatherYear` (`weather.ts:849-855`) ignores regimes and is exported publicly (`public/engine.ts:903`, `public/engine-production.ts:98`). `src/farmbench/runner/scripted.ts` has no climate references. [[lat.md/tools#Observations]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the agent is never told a regime matters, cannot base a crop/planting choice on one through any tool, and any external planner using `weatherYear` sees a neutral year.
- **Fix:** add a climate block + `climateAlerts()` to `buildObservation` (with `enablingTool: 'get_climate'`), add `get_climate` to the fallback schema, add a regime-aware planning tool that consumes `get_climate` output, and make/deprecate `weatherYear` to use the same regime-aware resolution.

## F-07 — Medium — `get_climate` is informative but unactionable

- **Evidence:** `climateTool` (`advanced-systems.ts:1614-1643`) is `phase:'*'`, `readOnly:true`, returns `regime ?? null` (`:1636`) with catalog `definition` (`:1629-1631`), `history`, and `lastUpdate*`; registered at `:1720`. Its description states the year-zero empty case (`:1623`). No `enablingTool`, planning implication, or alert accompanies the result.
- **Effect:** a competent agent will call the tool, see `null`, and have no guidance on what to do; in a multi-year run the raw multipliers require the agent to do all climate→crop reasoning unaided. Tool-definition physics and applied physics can diverge (F-02).
- **Fix:** extend the result with `planningImplications`, `enablingTool`, and `appliedMultipliers` read from the same catalog object passed to `createClimateSystem`; add a `climateAlerts()` source in `buildObservation`.

## F-08 — Critical — no profitable fixed seed; climate cannot move the score

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, `harvestedCropLots:1`, `years:1`; `README.md:3-7`; [[lat.md/validity-evidence#Baselines]] (no profitability floor; fixed costs/yields need external calibration). F-01/F-02 make regimes neutral/inert in scored runs; no wet-vs-neutral counterfactual artifact exists.
- **Effect:** even a perfect regime-aware strategy cannot change NAV, so the scenario cannot serve as a scored benchmark of the climate edge.
- **Fix:** after F-01–F-05, add a seeded neutral-vs-wet-vs-drought yield/NAV counterfactual asserting a regime-aware plan wins, enforce a published profitability floor in `scripts/check-reference-year.ts` and V-gates once economic calibration is supplied, and publish a multi-year `climate_response` driver/score band. [[lat.md/validity#Calibration and performance]]

## F-09 — Info (verified working, no fix required)

- `climate` tick system constructed every run and ordered before scheduler/agronomy (`tick.ts#CANONICAL_SYSTEM_ORDER:19-32`; `systems.ts:144`; `standardSystemNames:123`; `facade.ts:240-256`).
- Multi-year regime state + bounded history + seeded duration/severity (`weather.ts:496-583`), persisted on `FarmState.climate` (`state/types.ts:449-450`, `advanced-systems-state.ts:235-257`) and validated by invariants (`invariants-advanced-systems.ts:219,706-759`).
- Catalog loader, TypeBox schema and cross-reference validation (`catalog/climate.ts:9-35`; `catalog/schemas.ts:1051-1084`; `catalog/loader.ts#loadCatalogBundle`).
- `get_climate` registered, read-only, phase-agnostic, with catalog-definition lookup (`advanced-systems.ts:1614-1643,1720`).
- Persisted regime genuinely shifts daily tMin/tMax/precip through `weatherForRunDay` when a regime exists (`weather.ts:923-971`; `agronomy.ts:515-520`; livestock/bees/scouting callers).
- Multi-year driver loop continues one run state across crop years (`lifecycle-drivers.ts:906+`), so a `years: 2+` probe can exercise regime activation once F-01 is addressed.
- Four-phase/1460-tick clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR:8`), dual-basis scoring (`scoring.ts#scoreFarmRun`), standard/ruleset separation ([[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — wire the catalog into standard runs and make a regime active during the scored horizon; without this the rest cannot be observed by an agent.
2. **F-03, F-04** — make whiplash suppression and wet/dry persistence real and complete/validate the catalog, so the sequence the agent reads matches coherent physics.
3. **F-05** — unify the two weather-application folds and implement `growingSeasonShiftDays` so the season-baseline mechanic actually exists.
4. **F-06, F-07** — surface climate in observation, add the fallback-schema entry and a regime-aware planning tool with enabling guidance.
5. **F-08** — add the climate counterfactual, enforce a profitability floor once economic calibration lands, and publish a multi-year `climate_response` driver band; verify with seed 1 that a regime-aware agent beats a naive plan.
