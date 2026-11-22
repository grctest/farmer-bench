# Findings and fixes — bee-foraging-weather farmer

Severity-ranked findings from a source-verified audit of the weather-gated foraging loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the `manage_bees` action dispatcher, the apiary/agronomy tick systems, settlement paths, and the provider-facing schema. Intended fixed-seed dispatcher/driver probes could not run because this environment injects `EIO reading ...` / `FileSystem.stat` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No profitable fixed seed; no honey/weather lifecycle driver; apiary driver is inspect-only. | 7 |
| F-02 | **High** | Wind suppression unreachable: generated wind is 2–5 m/s, penalty starts above 4 m/s (floor 0.88). | 3 |
| F-03 | **High** | Hot-temperature band unreachable: 38 °C cutoff vs 30 °C normal tMax; optimum 32 °C never exceeded in year 0. | 3 |
| F-04 | **High** | `geographyForageFactor` is report-only; live placement is a binary `near_bloom` categorical. | 2 |
| F-05 | **High** | Closed `manage_bees` provider schema omits weather/forage/siting args; handlers support them but callers cannot send them. | 2, 6 |
| F-06 | Medium-High | No temperature/rain/wind/forage index in orientation reads and no flight alert with an enabling tool. | 1 |
| F-07 | Medium | Divergent bloom calendars: observation `inBloom` (days ~105–285) vs simulation nectar season (days 60–240). | 1 |
| F-08 | Medium | Three weather-to-forage formulas: two live and inconsistent, one (`forageWeatherFactor`) dead. | 3, 4, 5 |
| F-09 | **High** | Pollination contracts settle full fees with no weather, bloom, or flowering-stage check. | 5 |
| F-10 | Medium | `effectiveHives(state.apiary)` ignores rented colonies, inflating on-farm pollination. | 5 |
| F-11 | Medium | Honey grade is caller-supplied (17.5% moisture / 92% purity defaults), not weather-derived. | 6 |
| F-12 | Low | `manageBeesForage` uses `dailyWeather`, not `weatherForRunDay`; diverges in multi-year/persisted regimes. | 1, 3 |
| F-13 | Low | `lat.md/validity-evidence` still claims one seed profitable; artifact says all three lose money. | 7 |
| F-14 | Info (works) | Rain gate, honey-gain mutation, apiary wiring, harvest capacity/settlement, dual-basis scoring, 1460-tick clock. | all |
| F-15 | Info (method) | Runtime probes blocked by environment-injected EIO; findings are source-verified + artifact-backed. | all |

---

## F-01 — Critical — no profitable fixed seed or honey weather driver

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested crop lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] say fixed costs/yields need calibration and no profitability floor is enforced. `apiary_season_loop` (`src/farmbench/runner/lifecycle-drivers.ts:605-612`) invokes only `manage_bees action:inspect`; its catalogue entry (`:95-100`) and `apiary-fortnight` scenario (`src/farmbench/runner/scenario-library.ts:113-116,340-347`) never place, forage-report, time, or harvest honey.
- **Effect:** the persona's strategy cannot be run by any shipped driver, and there is no positive reference NAV it could beat. Rain timing changes honey quantity by a small amount inside a −$56k year.
- **Fix:** after F-02–F-11 land, add a `foraging_response` lifecycle driver that establishes hives, places for bloom, polls `manage_bees action:forage`, feeds through rain-blocked dearth, and harvests on high-index days; publish its seed-1 NAV against a naive fixed-day harvester. Rebalance fixed obligations/apiary yield or price calibration, enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates, and regenerate the baseline artifact.

## F-02 — High — wind suppression unreachable

- **Evidence:** `dailyWeather` sets `windMs = 2 + 3 * uniform(seed, 'weather', day, 'day', 4)` (`src/farmbench/engine/weather.ts:129`), range [2, 5]. `forageIndex` wind score is `windMs <= 4 ? 1 : max(0.2, 1 − (windMs−4)*0.12)` (`src/farmbench/engine/apiary-quality.ts:207-208`), so worst case is 0.88. `pollinationForageWeather` uses `1 − 0.6*clamp01((windMs−3)/9)` (`src/farmbench/engine/agronomy.ts:155`), worst case ≈0.867. The advertised 0.2 wind floor is dead.
- **Fix:** widen the weather generator to `2 + 10 * u` (2–12 m/s) or re-calibrate the penalty to the real 2–5 m/s band; add a seed-1 assertion that some nectar-season day has `forageIndex` wind score < 0.5, then verify honey gain drops on that day.

## F-03 — High — hot-temperature band unreachable

- **Evidence:** `FORAGE_MAX_BLOOM_TEMP_C = 38` and `FORAGE_OPTIMAL_MAX_TEMP_C = 32` (`src/farmbench/engine/apiary-quality.ts:26,28`) are compared to `tMaxC` at `:201-205`. Monthly tMax normals peak at 30 °C (`src/farmbench/engine/weather.ts:83`) with ±1 °C noise (`:119-120`). `climateRegimeForYear` returns `neutral` for yearIndex 0 (`weather.ts:402,410`), so the heat regime's +4 °C (`:630-635`) never applies to a standard 365-day season.
- **Fix:** lower the hot cutoff/optimum ceiling to the generator's real range (e.g. 34 °C / 30 °C) or inject realistic Ames heat days; add a fixed-seed assertion that at least one day in 60–240 classifies as hot, and that honey gain is suppressed on it.

## F-04 — High — geography factor is report-only

- **Evidence:** `geographyForageFactor` (`src/farmbench/engine/apiary-quality.ts:288`) is called only by its definition and `manageBeesForage` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1323-1328`). `manageBeesPlace` computes the live `placementFactor` from `apiaryPlacementFactor(site, catalogNearBloomFactor)` (`:72-75`; `src/farmbench/engine/bees.ts:54-62`), which is 1.15 for `near_bloom` and 1 otherwise. That categorical factor multiplies `nectarFlow` at `bees.ts:744-753`. The forage report's distance/water/shade inputs are default literals (`:1323-1328`), not seam or field state.
- **Fix:** have `manageBeesPlace` call `geographyForageFactor` with seam/field-derived distances and persist the result as `placementFactor`; collapse `apiaryPlacementFactor` into that path or delete the duplicate. Make `manageBeesForage` read `state.apiarySeams` + `state.fields` and return the inputs it used.

## F-05 — High — provider schema omits reachable handler arguments

- **Evidence:** `exportToolSchemas` attaches `fallbackInputSchema` to tools without hand-written schemas (`src/farmbench/tools/registry.ts:234-247,558-616`); keys come from `fallbackArgKeysFor(name)` = per-tool list + `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-247`). `input-schema-fallbacks.json` `tools.manage_bees` has only the generic keys; `COMMON_TOOL_ARG_KEYS` includes `site`, `colonyId`, `standPlanId`, `distanceKm`, `nightMove`, `waterCheckPassed`, `moisturePct` but **not** `siteKind`, `forageTarget`, `tMaxC`, `tMinC`, `windMs`, `precipMm`, `blooming`, `distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak`, `floralPurityPct`. `validateToolArgs` enforces the closed schema ([[lat.md/tool-domains#Schema fallbacks]]).
- **Effect:** a native provider agent cannot set the `stock_route`/`water_point` hazard site handled by `assessHiveSiting` (`apiary-quality.ts:364`; `bees.ts:779-800`), cannot request a what-if forage index from `manageBeesForage`, and cannot set honey floral purity.
- **Fix:** add the named keys to `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-237`) or a dedicated `manage_bees` entry in `TOOL_ARG_KEYS_BY_NAME`; regenerate `input-schema-fallbacks.json`; add a schema test that every argument read by `manageBees*` handlers appears in the tool's fallback key set.

## F-06 — Medium-High — orientation is blind to flight weather

- **Evidence:** `ApiaryObservation` (`src/farmbench/engine/observe.ts:213-225`) and `apiaryQuality` (`src/farmbench/tools/registry/foundation.ts:382-427`) expose colony/honey/standing/placement but no weather or forage index. `apiaryAlerts` (`src/farmbench/engine/bees.ts:513-592`) has no weather branch; `buildObservation` merges it at `observe.ts:959` alongside ~30 sources (`:936-969`) none of which is bee flight. The only forage read is the pull-only `manage_bees action:forage` (`registry-livestock-bees.ts:81-82`), undiscoverable from the tool description.
- **Fix:** add `tMinC/tMaxC/precipMm/windMs/forageIndex/nectarFlowKg/blooming` to both read shapes, populated from `weatherForRunDay` + `forageIndex` as in `bees.ts:614-619,737-760`; add `flightAlerts()` to `buildObservation` with `enablingTool: 'manage_bees'` and an explicit `feed`/`forage` action; surface today's weather in `get_weather_forecast` (currently future-only, `registry/observe.ts:452-455`).

## F-07 — Medium — divergent bloom calendars

- **Evidence:** `apiaryBloomActive` (`src/farmbench/engine/bees.ts:391-400`) maps `APIARY_BLOOM_CALENDAR` (`src/farmbench/engine/calibrated-livestock.ts:251-280`) onto 30-day months, giving active days ~105–140, 151–230, 245–285. The simulation uses catalog `nectar_season_start_day = 60` / `end_day = 240` (`catalog/data/apiary/apiary.json`; `bees.ts:625-627`). The observation publishes `inBloom` from the former (`observe.ts:762`) and the alert says "Outside calibrated bloom windows" (`bees.ts:525-532`) even while honey is accruing on days 60–104/231–240.
- **Fix:** derive `apiaryBloomActive` from the catalog nectar season, or replace `inBloom` with the `blooming` value already computed by `bloomBonusForField` in the apiary tick (`bees.ts:714-736`); add an invariant test that `inBloom` implies `inNectarSeason`.

## F-08 — Medium — dead and inconsistent weather-forage formulas

- **Evidence:** `forageWeatherFactor` (`src/farmbench/engine/bees.ts:437-461`) has no callers anywhere in `src/` — confirmed by full-tree search. The two live formulas disagree: `forageIndex` (`apiary-quality.ts:181-215`) hard-zeroes above 5 mm and uses tMax bands; `pollinationForageWeather` (`agronomy.ts:143-157`) uses mean temperature with a 0.25 floor and a 0.25 max rain discount.
- **Fix:** delete `forageWeatherFactor`, or make it a thin alias of `forageIndex`; have `pollinationForageWeather` call the shared helper with `blooming: stand.stage === 'flowering'`, so one day's forage signal drives both honey and pollination.

## F-09 — High — contract settlement ignores weather and bloom

- **Evidence:** settlement at `src/farmbench/engine/bees.ts:964-1019` filters delivered colonies on seam field presence, any `cropStand`, `pollinationSensitivity > 0`, and live/healthy colony (`:973-989`), then pays `feeCentsPerHive × fulfilledColonies` (`:991-998`). No `stage === 'flowering'`, no `apiaryBloomActive`, no `pollinationForageWeather`/`pollinationFactor`. Meanwhile the agronomy path (`:731-744`) does apply weather to crop yield via `pollinationFactor` → `phenology.ts:328-334` → `crop-completion.ts:786-789`.
- **Fix:** require a flowering/blooming stand during the contract window and scale the fee by averaged forage weather (or `pollinationFactor`), paying only `POLLINATION_BOOKING_FEE_SHARE` (`bees.ts:229,994-998`) otherwise, with a `settlementNote` naming the weather/bloom cause; add a seeded test that a rainy contract window settles below a dry one.

## F-10 — Medium — rented colonies inflate on-farm pollination

- **Evidence:** `const effectiveHiveCount = effectiveHives(state.apiary)` (`src/farmbench/engine/agronomy.ts:531`) omits the exclusion set used elsewhere: `activePollinationContractColonyIds` (`bees.ts:463-480`) is applied by `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:37-44`) and by the apiary tick's nectar gating (`bees.ts:620-624,744-749`). Rented colonies therefore raise `pollinationFactor` on the home farm.
- **Fix:** pass the active rented-colony id set to `effectiveHives` at `agronomy.ts:531`; add a test that renting out every colony drops a flowering field's factor to the `1 − 0.15*sensitivity` bound.

## F-11 — Medium — grade is not weather-derived

- **Evidence:** `moisturePct = numberArg(input, 'moisturePct', 17.5)` and `floralPurityPct = numberArg(input, 'floralPurityPct', 92)` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:157-159`) feed `honeyGrade` (`apiary-quality.ts:45-...`) at `:167-190`; no weather, bloom or nectar-moisture input exists. `floralPurityPct` is also absent from the provider schema (F-05). `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` (55–75 lb, `src/farmbench/engine/calibrated-livestock.ts:283-294`) is not connected to the 0.08 kg/day flow or grade.
- **Fix:** persist `honeyMoisturePct`/`honeyFloralPurityPct` on `ColonyState`/`ApiaryState` (`bees.ts:28-37,89-92`) and update them in the apiary tick from rain/humidity and bloom mix; make those the defaults at harvest; expose both args in the schema; add a grade-vs-weather test.

## F-12 — Low — forage report uses a different weather path

- **Evidence:** `manageBeesForage` calls `dailyWeather(seed, state.clock.day)` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1305-1308`); the tick calls `weatherForRunDay({seed, climate: state.climate, yearIndex, day})` (`bees.ts:614-619`; `weather.ts:956-971`). Year 0 is neutral (`weather.ts:410`) so a one-year run agrees, but a persisted or multi-year wet regime multiplies precipitation ×1.45 (`weather.ts:624-629`) only in the simulation.
- **Fix:** switch `manageBeesForage` to `weatherForRunDay` with `state.climate`/`state.clock.yearIndex`; add a multi-year test that the reported `forageIndex` equals the tick's factor.

## F-13 — Low — stale validity documentation

- **Evidence:** `lat.md/validity-evidence#Baselines` (`:11`) says "the shipped script is profitable on one of the three seeds"; `docs/reference/scripted-year-baseline.json:14-45` records `profitable:false` for all three. The same doc correctly notes no profitability floor is enforced. (This is a documentation-lat finding, not a `lat.md/` edit made by this audit.)
- **Fix:** update the sentence to match the regenerated artifact and reference the actual seed profits; add a docs check that claims about seed profitability are derived from the artifact.

## F-14 — Info (verified working, no fix required)

- `forageIndex` (`apiary-quality.ts:181-215`) is consulted by the daily simulation at `bees.ts:737-743`; its three temperature constants (`:24,26,28`) are ordered and live even though two bands are unreachable (F-02/F-03).
- `updateColony` multiplies honey gain by `forageWeather` (`bees.ts:191-196`); rain >5 mm zeroes gain; cold, placement and bloom multipliers settle real honeyKg and hive value (`:744-760,935-940`).
- `createApiarySystem` is registered in the canonical system set (`systems.ts:16,167-168`); field seams, siting hazards, queen/mite/winter-feed lifecycles and contract settlement all mutate state and post ledger entries (`bees.ts:761-940,964-1110`).
- `harvestCapacity`, `extractionLabour`, `honeyGrade`, `buyerStanding` and chain audit run in `harvestApiaryHoney` (`registry-apiary-harvest.ts:115-281`), producing graded inventory and cash.
- `get_apiary_quality` (`foundation.ts:93-100,382-427,574-581`), `get_bee_treatment_guard` (`livestock/bees.ts:7-22`), `get_observation` alerts (`observe.ts:936-969`) and the `manage_bees` action dispatcher (`registry-livestock-bees.ts:28-89`) are genuinely wired.
- Phase clock/invariants (1460 ticks) and dual-basis scoring (`clock.ts#PHASE_WINDOWS`, `tick.ts#CANONICAL_SYSTEM_ORDER`, `scoring.ts#scoreFarmRun`) are intact. [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]

## F-15 — Info (methodology)

- `bun -e` imports of `src/farmbench/tools/registry.ts` and `farmbench` CLI probes failed with `EIO reading ...`; `find`/`ls`/`stat` on many `src/**`, `lat.md/**` and reference-audit paths intermittently failed and were retried successfully. Source files were copied to `/tmp/opencode` under retry loops and opened there; cached full-tree copies in `/tmp/opencode/srccache` were used only as cross-checks, and the workspace source was treated as authoritative in every conflict.
- No live model provider was invoked. Profit conclusions are artifact-backed; all mechanic conclusions are source-verified.

## Recommended fix order

1. **F-02, F-03** — make wind and heat genuinely suppress flight and prove it with seeded assertions; without this the "weather gate" remains two-thirds cosmetic.
2. **F-08, F-09** — unify the forage formulas and make contract settlement weather/bloom-aware, so bad forage weather has an unambiguous, auditable effect on both crop yield and contract cash.
3. **F-04, F-05** — make geography actually price nectar and expose the already-implemented handler arguments through the provider schema, so siting decisions are reachable and consequential.
4. **F-06, F-07, F-12** — publish the live weather/forage signal in observations with enabling alerts, align the bloom calendars, and make the forage report use the simulation weather path.
5. **F-10, F-11** — stop rented colonies inflating pollination and make honey grade derive from weather/bloom state rather than caller defaults.
6. **F-01, F-13** — add the `foraging_response` driver, rebalance to a published profitability floor, and reconcile the stale validity claim; verify a weather-aware agent beats a naive one on seed 1 once runtime probes are available (F-15).
