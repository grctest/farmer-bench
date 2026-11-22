# Findings and fixes — spatial-convective-rain farmer

Severity-ranked findings from a source-verified audit of the spatial-convective-rain loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, along with the dispatcher/observation surface, work-order settlement, the realism grid tick, and the committed reference artifact. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures (`./node_modules/.bin/bun run farmbench --help` exits 126; many `src/**`, `.git` and tool JSON reads fail intermittently); no live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `convectiveRainCorrelation` / `SPATIAL_WEATHER_CORRELATION` / `spatialCorrelationPasses` are calibrated but test-only; no production rain draw decays by distance and no convective-cell system exists. | 2–4 |
| F-02 | **Critical** | Per-field rain is independent seeded noise in `fieldWeather`; `fieldLocationFromId` positions are ID hashes used only for hail/drift, so neighbours do not flood or dry together. | 1–4 |
| F-03 | **High** | `cellWeatherInputs` and the `weather-field.ts` sub-field layer are `@intentional-unwired`; the realism grid tick duplicates the math inline, and zones get one field-level weather. | 1, 3 |
| F-04 | **High** | No tool exposes field position, per-field rain, correlation or exposure; `get_weather_forecast` ignores its advertised `field_id`; no weather/spatial alert or enabling tool. | 1, 3, 4 |
| F-05 | **High** | Rain cannot reach flood/dry extremes: ~12 mm/day ceiling with the gamma generator unused, static `soil.saturation` drown gate, `/4` per-phase flux, and a one-year run that never leaves the `neutral` regime. | 2, 3, 5 |
| F-06 | Medium-High | No spatial-exposure state, diversified-vs-concentrated comparison, or scenario; `diversificationToolEntries` is enterprise-only and `standard` has no zones/grid. | 1, 4 |
| F-07 | **Critical** | No fixed seed is profitable and correlation is cosmetic, so no spatial play can move NAV; no spatial-rain counterfactual, no profitability floor. | 5 |
| F-08 | Info (works) | Field IDs/status, zone reads (realism), field-level rain reaching soil water/yield, realism grid water, 1460-tick clock, work-order settlement, dual-basis scoring, committed baseline. | all |

---

## F-01 — Critical — calibrated distance-decay correlation is test-only

- **Evidence:** `convectiveRainCorrelation` (`src/farmbench/engine/calibrated-weather.ts:193-200`) and `SPATIAL_WEATHER_CORRELATION` (`:186-190`, `convectiveRainDecayKm: 8.5`, 0.98 temperature/solar floors) plus `spatialCorrelationPasses` (`:203-212`) have no production callers. Repo-wide caller search finds them only in their definition module, the re-export block `src/farmbench/engine/weather.ts:9-13`, and `tests/unit/engine/calibrated-weather.test.ts:11,21,24,30,101-109`. `hailSwathIntensity` (`weather.ts:740-778`) and drift (`driftDepositionFactor`, `:803-847`) use `FieldLocation` but never rain correlation. No convective cell/storm function exists anywhere in `src/` (`distanceKm` occurrences are haul, manure and neighbour distances only).
- **Effect:** the persona's calibrated 8.5 km edge is inert; no pair of fields ever receives correlated rain from a shared storm. [[lat.md/weather#Field weather]] documents the helper as if it governs field rain.
- **Fix:** implement a seeded convective-cell draw on the `weather` stream (per day, 0–N centroids with radius from `SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm`) and use `convectiveRainCorrelation(distanceKm)` to distribute each cell's intensity to field positions. Replace the independent rain multiplier in `fieldWeather` (`weather.ts:366`) with the correlated contribution; keep a small uncorrelated residual. Call the same cell field from the agronomy tick (`agronomy.ts:551-556`), scouting (`scouting.ts:103-113`) and advisories (`field-work.ts:515-525,1473-1483`). Add a seeded test asserting that two fields 2 km apart have correlated daily rain and two 30 km apart do not.

## F-02 — Critical — field rain is independent; positions are ID hashes

- **Evidence:** `fieldWeather` computes `precipFactor = 0.8 + 0.4 * uniform(seed, 'weather', day, fieldId, 1)` (`weather.ts:366`); each field id has its own stream coordinate, so draws are independent. `fieldLocationFromId` (`weather.ts:720-732`) maps the id string through FNV hashing to `xM = (hash % 10000) - 5000`, `yM = (Math.floor(hash/10000) % 10000) - 5000`; its only consumers are `hailSwathIntensity` (`weather.ts:755`) and drift/neighbour geometry (`crop-operations.ts:64,579`; `crop-interventions.ts:26,235`). No tool or `FieldObservation` field returns `locationM`/`xM`/`yM` (stage 1).
- **Effect:** "neighbouring fields flood or dry together" is false by construction, and the agent cannot place or even see fields in space. IDs are stable, but spatial adjacency has no meaning and no control surface.
- **Fix:** introduce an explicit field-location state seam (real farm coordinates, not a hash) exposed through `get_field_status` (`observability.ts:158-207`) and `FieldObservation` (`observe.ts:173-190`); add `set_field_layout`/`get_field_layout` tools; make `fieldLocationFromId` a legacy fallback and pass real positions into the storm draw, hail and drift.

## F-03 — High — per-cell weather layer is intentionally unwired and duplicated

- **Evidence:** `cellWeatherInputs` (`src/farmbench/engine/spatial/weather-field.ts:141-156`) has no callers in `src/` or `tests/`. The module header (`:1-15`) states `@intentional-unwired`: "deterministic cell deltas/swaths are reserved for the realism_v1 grid tick and not yet consumed by any tick or tool." `hailSwathForDay`/`cellDelta` (`:65-134`) *are* used by `grid-tick.ts:98,401-435`, but that file recomputes the helper's body inline (`grid-tick.ts:431-435`: `precipMm: (dayPrecipMm/4) * delta.precipFactor`, `tMinC/tMaxC + delta.tempDeltaC`) instead of calling `cellWeatherInputs`. Cell noise is independent `0.9 + 0.2 * uniform(...)` (`weather-field.ts:112-113`). Zone development receives only `localWeather.tMinC/tMaxC` (`agronomy.ts:1185-1200`); `crop-zones.ts` imports no weather. The `FieldWeatherProfile` branch of `fieldWeather` (`weather.ts:369-384`) is dead on the live path because `agronomy.ts:551-556` passes no profile.
- **Effect:** no named production path converts a cell's weather into simulation inputs; the persona's "read each cell's weather" cannot be satisfied, and the duplicated formula can drift.
- **Fix:** call `cellWeatherInputs` from `grid-tick.ts:431-435` and remove the inline copy; feed it correlated storm rain and real positions; pass per-zone/per-cell precip into `advanceAllZones` and `get_field_status` zone rows; either supply a real `FieldWeatherProfile` or delete the dead branch. Add a realism-rain integration test.

## F-04 — High — no enabling tool or observation for spatial rain

- **Evidence:** `FieldObservation` (`observe.ts:173-190`) has no rain, position, correlation or exposure; `buildObservation`'s ~30 alert sources (`observe.ts:936-969`) include `workWindowAlerts` (`:961`) but nothing weather/correlation/spatial. `get_field_status` rows (`observability.ts:158-207`) carry soil and zone summaries only. `get_weather_forecast` (`tools/registry/observe.ts:409-497`) validates `days` (`:421-432`) and returns regional `forecastWeatherWithConfidence` (`:455-460`); although `field_id` is listed under `tools.get_weather_forecast` in `input-schema-fallbacks.json` (loaded via `input-schema-fallbacks.ts:7-13`, `TOOL_ARG_KEYS_BY_NAME`), the handler never reads it. The 339 fallback tool names contain no storm/rain/spatial/cell tool. Dispatcher `enablingTool` values are only livestock, crew, water/drainage and clock (`dispatcher.ts:1077,1118,1204,1255`; `water-operations.ts:334,374`).
- **Effect:** an agent cannot perceive, request or act on a spatial-rain decision; the tools that would expose it are either absent or advertise arguments they ignore. [[lat.md/tool-domains#Schema fallbacks]]
- **Fix:** add `rainMmLast24h`/`rainMmLast48h`, `locationM`, `correlationGroup`, `floodRisk`/`dryRisk` to `FieldObservation` and `get_field_status`; add a `spatialWeatherAlerts()` source to `buildObservation` with `enablingTool: 'set_field_layout'`; make `get_weather_forecast` honor `field_id` (return per-field correlated intervals) or remove the misleading fallback key; add read tools `get_field_layout`/`get_rain_exposure`.

## F-05 — High — rain events cannot reach flood/dry settlement extremes

- **Evidence:** `dailyWeather` (`weather.ts:103-148`) sets `precipMm = (normal.precip/daysInMonth) * rainIntensity` (`:126`), `rainIntensity` max ≈3.125 (`RAIN_INTENSITY_MEAN = 1.28` at `:92`, formula `:123-125`) → ~8–12 mm/day by month (≈14.4 mm after the 1.2 field factor). `PRECIPITATION_GAMMA`/`gammaPrecipMm` (`calibrated-weather.ts:143-181`) are not called by the generator. Rain reaches soil at `localWeather.precipMm / 4` per phase (`agronomy.ts:694-702`). The drown gate is `cropNutrients.soil.saturation >= 0.99 || floodActive` (`agronomy.ts:1058`) but `soil.saturation` is a texture constant 0.415–0.51 (`soil.ts:89-130`, copied at `:198`); the transient water-filled pore space at `soil.ts:394` is not used by that gate. `climateRegimeForYear` returns `'neutral'` for `yearIndex === 0` (`weather.ts:410`) and `advanceClimateState` holds `regime` undefined all year (`:568`), so the wet ×1.45 band (`applyClimateRegime`, `:624-628`) never applies in the scored season.
- **Effect:** even after F-01–F-03, storms are too weak and the wet gates too rigid to create the flood/dry outcomes that make diversification valuable. [[lat.md/weather#Daily weather]]
- **Fix:** generate wet-day amounts with `gammaPrecipMm` inside `dailyWeather`; compute dynamic water-filled pore space (or reuse `soil.ts:394`) in the drown/trafficability gates (`agronomy.ts:1058`, `crop-operations.ts` roll/crust gates) instead of static `saturation`; allow a one-year non-neutral regime or within-year wet/dry transitions; add a fixed-seed assertion that a >threshold multi-field rain event occurs before day 90.

## F-06 — Medium-High — no diversification mechanic or comparison surface

- **Evidence:** no `locationM`/exposure field exists in state or observation; a grep for `diversif|correlated|exposure|concentrat` in `src/farmbench` finds only enterprise `diversificationToolEntries` (`tools/registry.ts:28,168`), `owner-exposure` safety records, and a `Compound storm exposure` scenario label (`runner/scenario-library.ts:248`). `standard` disables zones and grids (`run-config.ts#STANDARD_SPATIAL`, [[lat.md/architecture#Rulesets and comparability]]), so the default audited run has no cells. There is no tool or driver that compares a diversified footprint with a concentrated one.
- **Effect:** the persona's strategy has no defined decision variable, no measurement, and no scenario evidence. [[lat.md/spatial-realism#Field zones]]
- **Fix:** add a `FieldExposureState` seam with `correlatedExposurePct` computed from real positions and `convectiveRainCorrelation`; expose `get_rain_exposure` and a footprint choice (`set_field_layout` or a per-field `correlationGroup` on planting); surface exposure in `get_observation` and `get_profit_levers`; add a diversified-vs-concentrated scenario family with a published band.

## F-07 — Critical — no profitable seed; spatial play cannot move NAV

- **Evidence:** `docs/reference/scripted-year-baseline.json:16-44` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested lot. `README.md:3-7` says the shipped driver is not reliably profitable; [[lat.md/validity-evidence#Baselines]] says `scripts/check-reference-year.ts` checks reproducibility but enforces no profitability floor. With F-01–F-05, spatial exposure is invisible to `yieldPotential`/`harvestedYield` and NAV. No lifecycle driver or scenario isolates spatial diversification (`runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS`, [[lat.md/runner-scripts#Stress packs and scenario families]]).
- **Effect:** even a perfect spatial strategy leaves the year deep in the red and cannot be shown to beat a naive concentrated planter.
- **Fix:** after the physics lands, add a seed-1 diversified-vs-clustered counterfactual asserting lower NAV variance / higher minimum NAV for the diversified arm; rebalance fixed costs, rent, capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]); add a `spatial_diversification` driver publishing its score band.

## F-08 — Info (verified working, no fix required)

- `get_field_status`/`get_fields` reads with soil, zone and crop summaries (`observability.ts:91-211`); `get_climate` and `get_weather_forecast` registered reads (`advanced-systems.ts#advancedSystemsToolEntries`; `observe.ts:409-497`); `get_observation` via `buildObservation` (`observe.ts:667`). [[lat.md/tool-catalog#Observation and memory]]
- Real per-field rain mutates soil and yield: `fieldWeather` in the agronomy tick (`agronomy.ts:551-556`) → `updateSoilWithFlux` (`:694-702`) → `waterStress` (`soil.ts:438-445`) → yield factors. Tile drainage changes water response by field (`agronomy.ts:570-606`; [[lat.md/land-water#Drainage]]).
- Realism grid per-cell water advance (`grid-tick.ts:390-446`) and zone crop advance (`agronomy.ts:1185-1202`) settle real state when `realism_v1` data is present. [[lat.md/spatial-realism#Grid truth]]
- Deterministic seeded draws and stream isolation (`core/rng.ts#RNG_STREAMS`), 4-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), work-order creation/activation/settlement ([[lat.md/scheduler]]), and dual-basis scoring (`scoring.ts#scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]).

## Recommended fix order

1. **F-01, F-02** — make correlation real: add the convective-cell draw, wire `convectiveRainCorrelation` into `fieldWeather`, and give fields real, agent-visible positions (the loop cannot start without these).
2. **F-03** — feed the correlated rain into per-cell/per-zone inputs through `cellWeatherInputs` (remove the inline duplicate) so "each cell's weather" becomes live.
3. **F-05** — make storms consequential: gamma rainfall, dynamic wetness gates, and a reachable wet/dry regime, so flood/dry risk is a real settlement outcome.
4. **F-04** — expose position, rain, correlation and exposure through tools, observations, alerts and enabling tools so an agent can perceive and act on the mechanic.
5. **F-06** — add an exposure metric, footprint-choice action and a diversified-vs-concentrated scenario with a published band.
6. **F-07** — rebalance economics, enforce a profitability floor, and verify on `--seed 1` that a diversification-aware agent beats a concentrated planter once runtime probes are available.
