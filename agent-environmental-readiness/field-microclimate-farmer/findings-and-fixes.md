# Findings and fixes — field-microclimate farmer

Severity-ranked findings from a source-verified audit of the field-microclimate operational loop. Every section-4 symbol was opened in real source and its callers traced across the entire cached `src/` tree (215 engine modules, all tool registries, state, spatial, runner, catalog and scripts). The intended fixed-seed dispatcher/driver probes could not run because this environment injects `EIO reading ...` failures on most `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `FieldWeatherProfile` is never constructed or passed: all four microclimate attributes are inert outside their declaration. | 1–3, 6 |
| F-02 | **Critical** | No field state, catalog data or tool schema carries frost pocket / elevation / hail multiplier / drydown rate; persona cannot read its inputs. | 1, 2 |
| F-03 | **Critical** | Hail differentiation is flattened: multiplier unused, `regionalIntensity:1`, 0.35 floor, global young-stand kill. | 4 |
| F-04 | **High** | Forecast ignores `field_id`; per-field resolution is id-hashed RNG noise, not a profile or catalog location. | 1, 2 |
| F-05 | **High** | Standing-crop drydown uses a crop-level catalog rate and regional `dailyWeather`; no per-field drydown rate reaches harvest. | 5, 6 |
| F-06 | High | `aerationEquilibriumMoisturePct` is live but is bin aeration with no drydown-rate parameter; not the field mechanic. | 5 |
| F-07 | Medium-High | `frostHarvestGate` dead; planting frost gate is regional/structure-only; frost event clamps field soil temperature. | 3, 6 |
| F-08 | Medium-High | `cellWeatherInputs` has no callers and its math is duplicated inline; cell weather is realism-only and off on standard. | 2, 4 |
| F-09 | **Critical** | No fixed seed is profitable and no microclimate scenario/counterfactual exists; strategy cannot move NAV. | 7 |
| F-10 | Info | Dead/duplicate code: unreachable swath branch, `hailDamageFactor` with no callers, `@intentional-unwired` comment stale for cellDelta. | 2, 4 |
| F-11 | Info (works) | Field/forecast/climate reads, per-field weather noise, swath geometry, agronomy GDD/quality/kill, harvest settlement, aeration tool, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — `FieldWeatherProfile` is never supplied

- **Evidence:** `FieldWeatherProfile` is declared at `src/farmbench/engine/weather.ts:330-341` with `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier`, `locationM`. `fieldWeather` accepts it as a 5th optional parameter (`:353`) and reads elevation/pocket at `:369-384`, but all production callers pass only four arguments: `agronomy.ts:551-556,1185-1190`, `scouting.ts:103-113`, `field-work.ts:515-525,1473-1483`, `spray-ticket-terms.ts:231-236`. A whole-tree search finds the four attribute names only in `weather.ts` (their declaration/handling). [[lat.md/weather#Field weather]]
- **Effect:** the elevation and frost-pocket physics in `fieldWeather` never execute in a season; the persona's two cold/elevation levers are inert.
- **Fix:** introduce `weatherForField(state, field, day)` that composes `weatherForRunDay({...})` with `fieldWeather(..., field.microclimate)` and replace every call site above with it. Add a lint/test guard that fails if a `fieldWeather` call omits the profile, so the argument cannot silently disappear again.

## F-02 — Critical — profiles are absent from state, catalogs and tool schemas

- **Evidence:** `FieldState` (`state/field-state.ts:27-193`) has no microclimate fields or location; `FieldWeatherProfile` exists only as a function parameter. `FieldObservation` (`observe.ts:173-190`), `get_field_status` output (`observability.ts:158-190`) and all 339 generated fallback schemas (`input-schema-fallbacks.json`, built by `input-schema-fallbacks.ts:11,105,240,253`) omit the four attributes; only frost *override* keys exist. No tool registration named `get_field_microclimate` exists. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the agent cannot read the very inputs it is supposed to differentiate on; [[lat.md/weather#Field weather]] documents a published profile that is not published anywhere in the product.
- **Fix:** add optional `microclimate?: FieldWeatherProfile` to `FieldState`, seed it from a new catalog/scenario table, extend `FieldObservation`, `buildObservation` (`:672-700`) and `getFieldStatus`, and add a hand-written `get_field_microclimate` tool (the generated fallback vocabulary has no microclimate keys).

## F-03 — Critical — hail exposure cannot change field outcomes

- **Evidence:** `hailRiskMultiplier` is read only inside `hailDamageForField` (`weather.ts:784,788`); agronomy's call supplies `regionalIntensity:1` and `swathIntensity:Math.max(0.35, hailSwathIntensity({...}))` but no multiplier (`agronomy.ts:1002-1017`). `hailActive` is a global `isEventActive('hail', ...)` flag (`:784-788`) that kills every emergence/vegetative stand regardless of swath (`:1064-1071`). [[lat.md/crops#Yield and harvest]]
- **Effect:** a sheltered field and an exposed field take the same ≥17.5 % quality haircut and the same stand kill on a hail day; the 0.35 floor means fields outside the band are still damaged.
- **Fix:** pass `field.microclimate.hailRiskMultiplier` into `hailDamageForField`, derive regional intensity from the hail event severity, remove the 0.35 floor, and make the young-stand kill conditional on a per-field intensity computed from swath × location × multiplier. Add a two-field counterfactual asserting different survival/quality for multipliers 0 vs 2.

## F-04 — High — forecast-to-field resolution is id noise, and `field_id` is ignored

- **Evidence:** `fieldWeather` uses `fieldId` only as an RNG coordinate (`:45-49`); `fieldLocationFromId` (`:720-732`) is an FNV hash used only by `hailSwathIntensity` (`:755`). `get_weather_forecast` accepts `field_id` in its fallback schema but the handler reads only `days`, `seed` and sensors (`observe.ts:418-480`). [[lat.md/weather#Forecasts]]
- **Effect:** there is no public tool path from a regional forecast to a field forecast; two fields differ by a random ±1 °C offset, not by their documented attributes.
- **Fix:** add a field-aware forecast tool that calls `weatherForField` for `field_id`, publish resolved `tMinC`/`precipMm` in `get_field_status`, and make field locations catalog-backed (falling back to `fieldLocationFromId` for legacy fields).

## F-05 — High — drydown rate is crop-level, not per-field

- **Evidence:** `estimateHarvestMoisture` (`crop-completion.ts:354-411`) takes `drydownRatePctPerDay` from `midpoint(profile.field_drydown_rate_pct_per_day)` of the grain-handling catalog (`:366,397,406`; `catalog/data/grain-handling.json`: corn 0.5–0.8, soybean 1.0–1.5) and builds weather days with `dailyWeather(seed, day)` (`:387`), bypassing `weatherForRunDay` and `fieldWeather`. The result reaches lots at `:795-800,897,1036`. [[lat.md/crops#Yield and harvest]]
- **Effect:** every field of a crop dries at the same rate under the same regional series; the persona cannot harvest a slow-drying pocket later for a better grade.
- **Fix:** thread `field.microclimate.drydownRatePctPerDay` into `estimateHarvestMoisture`, fall back to the catalog value when absent, and replace `dailyWeather(seed, day)` with the field-resolved weather helper from F-01.

## F-06 — High — aeration is a separate mechanic, not field drydown

- **Evidence:** `aerationEquilibriumMoisturePct` (`drying.ts:371-386`) takes only air temperature and RH; `aerateGrainLot` (`:586-676`) uses it to mutate stored-lot moisture/grade with a fan bill and is exposed as `manage_grain_storage action='aerate'` (`storage.ts:640-652`).
- **Effect:** the section-4 symbol is live and settles real state, but it cannot answer "does drydown rate drive a real moisture trajectory?" — no drydown rate exists in its inputs. Treating it as the field mechanic hides F-05.
- **Fix:** keep it as the bin-aeration authority; document the boundary in [[lat.md/crops#Yield and harvest]] and add a `resolveAerationHumidity`-style provenance field to its result data so agents can distinguish bin drying from standing-crop drydown.

## F-07 — Medium-High — frost gates dead or regional; event clamp flattens soil temperature

- **Evidence:** `frostHarvestGate` (`weather.ts:670-718`) is "helper only" with no callers. Planting uses `dailyWeather(...).tMinC` when no forecast is passed (`registry-work-order-planting.ts:714`) and `frostAdjustedForecastMinC` adds only structure buffer (`protected-cultivation.ts:114-119`). Frost events clamp `fieldAirTemp` to ≤ −2 °C for all fields (`agronomy.ts:557-559`), feeding identical soil thermal settlement (`:694-702`).
- **Fix:** wire `frostHarvestGate` into `createHarvestWorkOrder` (`field-work.ts:428-435`) with `enablingTool` and `qualityRisk`; use field-resolved tMin in the planting gate and add frost-pocket offset to `frostAdjustedForecastMinC`; keep the event clamp only where a regional freeze is physically uniform.

## F-08 — Medium-High — cell weather helper dead and duplicated; realism-only

- **Evidence:** `cellWeatherInputs` (`spatial/weather-field.ts:141-156`) has no callers; `grid-tick.ts:431-433` inlines `precipMm`/`tMinC`/`tMaxC` math instead. `cellDelta`/`hailSwathForDay` are called from `grid-tick.ts:98,401,421`, but `gridTickEnabled` returns false for `standard` and requires zones plus gridRef (`:209-214`), and `applyGridTickToState` no-ops on standard (`:670`). [[lat.md/spatial-realism#Grid truth]]
- **Fix:** call `cellWeatherInputs` from `grid-tick.ts:431-433` so one helper owns the math; update the `@intentional-unwired` comment at `weather-field.ts:11-14` (it is now partially stale); if per-field/cell microclimate is meant to work on standard runs, promote the profile seam out of realism or publish a clear `realism_v1`-only gate in the tool description.

## F-09 — Critical — no profitable seed and no microclimate counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] note uncalibrated fixed costs/yield and no profitability floor; `scripts/check-reference-year.ts` verifies reproducibility only. No microclimate driver/scenario exists (`lifecycle-drivers.ts:33-40`; "microclimate" appears once in `src/`, at `weather.ts:326`).
- **Fix:** after F-01–F-08, add a `field_microclimate` driver/scenario with contrasting profile pairs under one forecast, assert NAV/moisture/yield differences and order reversal on assignment swap, then rebalance economics from external data and enforce a published floor in `scripts/check-reference-year.ts` plus the V-gates. [[lat.md/validity#Calibration and performance]]

## F-10 — Info — dead and duplicate code to clean up

- **Evidence:** `weather.ts:771` `if (perpendicular > width) return 0;` is unreachable after `:770`; `yield.ts:313` `hailDamageFactor` has no callers in `src/`; `FieldWeatherProfile.drydownRatePctPerDay` (`weather.ts:336`) is neither read by `fieldWeather` nor supplied anywhere; `weather-field.ts:11-14` claims all cell helpers are unwired although `grid-tick.ts` now calls two of them.
- **Fix:** delete the unreachable branch, either wire or delete `hailDamageFactor`, and keep declarations, comments and callers in sync so the next audit is not misled by stale intent comments.

## F-11 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` (`observability.ts:91-100`, `observe.ts:278`), `get_weather_forecast` (`observe.ts:412-480`) and `get_climate` (`advanced-systems.ts:1614-1645`) are live phase-safe reads.
- `fieldWeather` per-field RNG offsets and `weatherForRunDay` regime application reach agronomy GDD, soil flux, pollination and frost kill (`agronomy.ts:551-559,694-742,721-730,1046-1057`).
- `hailSwathIntensity` geometry and `fieldLocationFromId` are real deterministic functions (`weather.ts:720-778`), and their quality term reaches yield (`agronomy.ts:1002-1017`; `crop-completion.ts:786-789`).
- Per-field `harvest_field` work orders settle graded lots with moisture and dockage (`field-work.ts:428-435`; `crop-completion.ts:786-824,897,1036`).
- `aerationEquilibriumMoisturePct` → `aerateGrainLot` is wired to a tool and mutates lot moisture/grade with a posted fan cost (`drying.ts:371-386,586-676`; `storage.ts:640-652`).
- Four-phase/365-day clock (1460 ticks; `clock.ts:20`, `calendar.ts:4-8`), dual-basis scoring (`scoring.ts:436`), and standard/ruleset separation ([[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — give fields a profile and make it reach every weather call; without this the entire lens is inert.
2. **F-03, F-05** — make hail exposure and drydown rate actually change field state and harvest moisture; these are the persona's two differentiating levers.
3. **F-04, F-07, F-08** — make forecasts field-resolving, wire the frost gates, and consolidate cell-weather math so the documented symbols are the live authorities.
4. **F-06, F-10** — document the aeration boundary and remove dead/duplicate code and stale comments.
5. **F-09** — add the microclimate counterfactual driver and profitability evidence; verify a profile-aware agent beats a naive plan on seed 1 once runtime probes are available.
